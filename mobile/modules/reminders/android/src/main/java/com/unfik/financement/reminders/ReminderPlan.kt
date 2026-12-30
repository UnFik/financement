package com.unfik.financement.reminders

import java.util.Calendar
import java.util.GregorianCalendar
import java.util.Locale
import java.util.TimeZone

data class Reminder(val id: String, val remindOn: String, val dueOn: String)

data class ReminderState(
  val plan: List<Reminder> = emptyList(),
  val shown: Map<String, String> = emptyMap(),
  val visible: Set<String> = emptySet()
)

data class ReminderRun(val state: ReminderState, val show: Boolean, val alarmAt: Long?)

object ReminderPlan {
  private const val HOUR = 9

  fun replace(state: ReminderState, incoming: List<Reminder>, now: Long, zone: TimeZone): ReminderState {
    val today = dayOf(now, zone)
    val waiting = state.plan.mapTo(HashSet()) { it.id }
    val plan = incoming.filter {
      it.dueOn >= today && it.id !in state.shown && (timeOf(it.remindOn, zone) > now || it.id in waiting)
    }
    val open = incoming.mapTo(HashSet()) { it.id }
    return state.copy(plan = plan, visible = state.visible.filterTo(HashSet()) { it in open })
  }

  fun run(state: ReminderState, now: Long, zone: TimeZone, canShow: Boolean): ReminderRun {
    val today = dayOf(now, zone)
    val (ready, waiting) = state.plan
      .filter { it.dueOn >= today }
      .partition { timeOf(it.remindOn, zone) <= now }
    val shown = state.shown.filterValues { it >= today } + ready.associate { it.id to it.dueOn }
    val show = canShow && ready.isNotEmpty()
    val visible = if (show) state.visible + ready.map { it.id } else state.visible
    return ReminderRun(
      ReminderState(waiting, shown, visible),
      show,
      waiting.minOfOrNull { timeOf(it.remindOn, zone) }
    )
  }

  fun ids(state: ReminderState): List<String> =
    (state.plan.map { it.id } + state.shown.keys).distinct()

  fun encode(state: ReminderState): String =
    (state.plan.map { listOf("plan", it.id, it.remindOn, it.dueOn) } +
      state.shown.map { listOf("shown", it.key, it.value) } +
      state.visible.map { listOf("visible", it) })
      .joinToString("\n") { it.joinToString("\t") }

  fun decode(text: String): ReminderState {
    val rows = text.lineSequence().map { it.split("\t") }.toList()
    return ReminderState(
      rows.filter { it[0] == "plan" }.map { Reminder(it[1], it[2], it[3]) },
      rows.filter { it[0] == "shown" }.associate { it[1] to it[2] },
      rows.filter { it[0] == "visible" }.mapTo(HashSet()) { it[1] }
    )
  }

  private fun timeOf(day: String, zone: TimeZone): Long {
    val (year, month, date) = day.split("-").map { it.toInt() }
    return GregorianCalendar(zone, Locale.ROOT).apply {
      clear()
      set(year, month - 1, date, HOUR, 0, 0)
    }.timeInMillis
  }

  private fun dayOf(time: Long, zone: TimeZone): String {
    val calendar = GregorianCalendar(zone, Locale.ROOT).apply { timeInMillis = time }
    return String.format(
      Locale.ROOT,
      "%04d-%02d-%02d",
      calendar.get(Calendar.YEAR),
      calendar.get(Calendar.MONTH) + 1,
      calendar.get(Calendar.DAY_OF_MONTH)
    )
  }
}
