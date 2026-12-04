package com.anatofit.homeworkout;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Re-registers the user's native daily workout reminder after device reboot.
 */
public final class BootReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            if (DailyReminderReceiver.isEnabled(context)) {
                DailyReminderReceiver.scheduleNext(
                        context,
                        DailyReminderReceiver.getHour(context),
                        DailyReminderReceiver.getMinute(context));
            }
        }
    }
}
