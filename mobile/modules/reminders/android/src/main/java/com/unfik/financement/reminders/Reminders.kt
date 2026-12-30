package com.unfik.financement.reminders

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.net.Uri
import android.os.Build
import java.util.TimeZone

data class ReminderTexts(val title: String, val body: String, val channel: String)

object Reminders {
  private const val ACTION_ALARM = "com.unfik.financement.reminders.ALARM"
  private const val CHANNEL_ID = "bills"
  private const val NOTIFICATION_ID = 1
  private const val BILLS_LINK = "financement://bills"

  @Synchronized
  fun setPlan(context: Context, incoming: List<Reminder>, texts: ReminderTexts) {
    val preferences = preferences(context)
    val state = ReminderPlan.replace(
      read(preferences), incoming, System.currentTimeMillis(), TimeZone.getDefault()
    )
    preferences.edit()
      .putString("title", texts.title)
      .putString("body", texts.body)
      .putString("channel", texts.channel)
      .putString("state", ReminderPlan.encode(state))
      .commit()
    if (state.visible.isEmpty()) {
      notifications(context).cancel(NOTIFICATION_ID)
    }
    run(context)
  }

  @Synchronized
  fun plannedIds(context: Context): List<String> = ReminderPlan.ids(read(preferences(context)))

  fun isAllowed(context: Context): Boolean {
    val manager = notifications(context)
    if (!manager.areNotificationsEnabled()) {
      return false
    }
    return Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
      manager.getNotificationChannel(CHANNEL_ID)?.importance != NotificationManager.IMPORTANCE_NONE
  }

  @Synchronized
  fun run(context: Context) {
    val preferences = preferences(context)
    val result = ReminderPlan.run(
      read(preferences),
      System.currentTimeMillis(),
      TimeZone.getDefault(),
      canShow(context, preferences)
    )
    preferences.edit().putString("state", ReminderPlan.encode(result.state)).commit()
    if (result.show) {
      show(context, preferences)
    }
    schedule(context, result.alarmAt)
  }

  private fun preferences(context: Context) =
    context.getSharedPreferences("reminders", Context.MODE_PRIVATE)

  private fun read(preferences: SharedPreferences) =
    ReminderPlan.decode(preferences.getString("state", "").orEmpty())

  private fun notifications(context: Context) =
    context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

  private fun canShow(context: Context, preferences: SharedPreferences): Boolean {
    val manager = notifications(context)
    if (!manager.areNotificationsEnabled()) {
      return false
    }
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      return true
    }
    val name = preferences.getString("channel", null) ?: return false
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL_ID, name, NotificationManager.IMPORTANCE_DEFAULT)
    )
    return manager.getNotificationChannel(CHANNEL_ID).importance != NotificationManager.IMPORTANCE_NONE
  }

  private fun show(context: Context, preferences: SharedPreferences) {
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(context, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(context)
    }
    builder
      .setSmallIcon(R.drawable.reminder_small_icon)
      .setContentTitle(preferences.getString("title", null))
      .setContentText(preferences.getString("body", null))
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setContentIntent(openBills(context))
      .setAutoCancel(true)
    notifications(context).notify(NOTIFICATION_ID, builder.build())
  }

  private fun openBills(context: Context) =
    PendingIntent.getActivity(
      context,
      0,
      Intent(Intent.ACTION_VIEW, Uri.parse(BILLS_LINK)).setPackage(context.packageName),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

  private fun schedule(context: Context, time: Long?) {
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val operation = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, ReminderReceiver::class.java).setAction(ACTION_ALARM),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
    if (time == null) {
      manager.cancel(operation)
    } else {
      manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, operation)
    }
  }
}
