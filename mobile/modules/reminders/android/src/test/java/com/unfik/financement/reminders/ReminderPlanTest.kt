package com.unfik.financement.reminders

import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ReminderPlanTest {
  private val wib = TimeZone.getTimeZone("Asia/Jakarta")
  private val wit = TimeZone.getTimeZone("Asia/Jayapura")
  private val motor = Reminder("a1", "2026-12-28", "2026-12-31")

  private fun at(day: Int, hour: Int, minute: Int = 0, zone: TimeZone = wib): Long =
    GregorianCalendar(zone, Locale.ROOT).apply {
      clear()
      set(2026, Calendar.DECEMBER, day, hour, minute, 0)
    }.timeInMillis

  private fun planned(vararg reminders: Reminder, now: Long = at(21, 10)) =
    ReminderPlan.replace(ReminderState(), reminders.toList(), now, wib)

  private fun restart(state: ReminderState) = ReminderPlan.decode(ReminderPlan.encode(state))

  @Test
  fun setsOneAlarmForNineOfTheNextReminderDay() {
    val later = Reminder("b1", "2027-01-28", "2027-01-31")
    val run = ReminderPlan.run(planned(later, motor), at(21, 10), wib, true)

    assertFalse(run.show)
    assertEquals(at(28, 9), run.alarmAt)
  }

  @Test
  fun showsNothingBeforeNine() {
    val run = ReminderPlan.run(planned(motor), at(28, 8, 59), wib, true)

    assertFalse(run.show)
    assertEquals(at(28, 9), run.alarmAt)
  }

  @Test
  fun showsTheReminderAfterARestart() {
    val restarted = restart(ReminderPlan.run(planned(motor), at(27, 12), wib, true).state)

    assertEquals(at(28, 9), ReminderPlan.run(restarted, at(27, 20), wib, true).alarmAt)
    assertTrue(ReminderPlan.run(restarted, at(28, 9), wib, true).show)
  }

  @Test
  fun usesNineOfTheNewTimeZoneOneTime() {
    val moved = ReminderPlan.run(planned(motor), at(27, 12, zone = wit), wit, true)
    assertEquals(at(28, 9, zone = wit), moved.alarmAt)

    val inWit = ReminderPlan.run(moved.state, at(28, 9, zone = wit), wit, true)
    assertTrue(inWit.show)

    val back = ReminderPlan.run(restart(inWit.state), at(28, 9), wib, true)
    assertFalse(back.show)
    assertNull(back.alarmAt)
  }

  @Test
  fun showsTheLateReminderOneTimeAfterThePhoneWasOff() {
    val start = ReminderPlan.run(restart(planned(motor, now = at(26, 10))), at(29, 12), wib, true)

    assertTrue(start.show)
    assertFalse(ReminderPlan.run(restart(start.state), at(29, 13), wib, true).show)
  }

  @Test
  fun givesOneNotificationForThreeBillsOnOneDay() {
    val bills = listOf("a1", "b1", "c1").map { Reminder(it, "2026-12-28", "2026-12-31") }
    val run = ReminderPlan.run(planned(*bills.toTypedArray()), at(28, 9), wib, true)

    assertTrue(run.show)
    assertEquals(setOf("a1", "b1", "c1"), run.state.visible)
    assertNull(run.alarmAt)
  }

  @Test
  fun showsTheReminderOnTheDueDate() {
    assertTrue(ReminderPlan.run(planned(motor), at(31, 23), wib, true).show)
  }

  @Test
  fun showsNothingTheDayAfterTheDueDate() {
    val old = Reminder("z1", "2026-12-18", "2026-12-21")
    val run = ReminderPlan.run(planned(old, now = at(17, 10)), at(22, 0), wib, true)

    assertFalse(run.show)
    assertNull(run.alarmAt)
    assertEquals(emptyList<Reminder>(), run.state.plan)
  }

  @Test
  fun doesNotShowAReminderTwoTimesAfterANewPlan() {
    val shown = ReminderPlan.run(planned(motor), at(28, 9), wib, true).state
    val again = ReminderPlan.replace(shown, listOf(motor), at(28, 10), wib)

    assertFalse(ReminderPlan.run(again, at(28, 10), wib, true).show)
    assertEquals(setOf("a1"), again.visible)
  }

  @Test
  fun ignoresANewReminderWithAPassedTime() {
    val state = planned(motor, now = at(28, 9))

    assertEquals(emptyList<Reminder>(), state.plan)
    assertFalse(ReminderPlan.run(state, at(28, 10), wib, true).show)
  }

  @Test
  fun keepsALateReminderThatWasAlreadyInThePlan() {
    val state = ReminderPlan.replace(planned(motor), listOf(motor), at(28, 9, 30), wib)

    assertTrue(ReminderPlan.run(state, at(28, 9, 30), wib, true).show)
  }

  @Test
  fun givesTheReminderAgainForAPaymentThatIsTakenBackInTime() {
    val paid = ReminderPlan.replace(planned(motor), emptyList(), at(21, 11), wib)
    assertNull(ReminderPlan.run(paid, at(21, 11), wib, true).alarmAt)

    val open = ReminderPlan.replace(paid, listOf(motor), at(22, 10), wib)
    assertEquals(at(28, 9), ReminderPlan.run(open, at(22, 10), wib, true).alarmAt)
  }

  @Test
  fun givesEachIdOfTheLastPlanWithTheShownOnes() {
    val later = Reminder("b1", "2027-01-28", "2027-01-31")
    val state = ReminderPlan.run(planned(motor, later), at(28, 9), wib, true).state

    assertEquals(setOf("a1", "b1"), ReminderPlan.ids(state).toSet())

    val again = ReminderPlan.replace(state, listOf(motor, later), at(28, 10), wib)
    assertEquals(setOf("a1"), again.visible)
  }

  @Test
  fun forgetsTheVisibleNotificationWhenItsDueDatesAreClosed() {
    val shown = ReminderPlan.run(planned(motor), at(28, 9), wib, true).state

    assertEquals(emptySet<String>(), ReminderPlan.replace(shown, emptyList(), at(28, 10), wib).visible)
  }

  @Test
  fun doesNotShowAPassedReminderAfterThePermissionIsGiven() {
    val refused = ReminderPlan.run(planned(motor), at(28, 9), wib, false)
    assertFalse(refused.show)

    val given = ReminderPlan.replace(refused.state, listOf(motor), at(29, 10), wib)
    assertFalse(ReminderPlan.run(given, at(29, 10), wib, true).show)
  }
}
