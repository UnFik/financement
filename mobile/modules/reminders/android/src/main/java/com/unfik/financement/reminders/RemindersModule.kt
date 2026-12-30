package com.unfik.financement.reminders

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class ReminderRecord : Record {
  @Field var id: String = ""

  @Field var remindOn: String = ""

  @Field var dueOn: String = ""
}

class TextsRecord : Record {
  @Field var title: String = ""

  @Field var body: String = ""

  @Field var channel: String = ""
}

class RemindersModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Reminders")

    AsyncFunction("plannedIds") { ->
      Reminders.plannedIds(context())
    }

    AsyncFunction("isAllowed") { ->
      Reminders.isAllowed(context())
    }

    AsyncFunction("setPlan") { reminders: List<ReminderRecord>, texts: TextsRecord ->
      Reminders.setPlan(
        context(),
        reminders.map { Reminder(it.id, it.remindOn, it.dueOn) },
        ReminderTexts(texts.title, texts.body, texts.channel)
      )
    }
  }

  private fun context() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
}
