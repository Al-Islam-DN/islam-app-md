package com.alislammd.imanfitnesss;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;


import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * Native Firebase Cloud Messaging receiver.
 *
 * Displays notification and data payloads on the prayer-alerts channel;
 * tapping opens MainActivity (the Lovable-hosted app). Token refreshes
 * are stored locally for registration by the signed-in web app
 * (see PushTokenStore / ANDROID.md).
 */
public class ImanFirebaseMessagingService extends FirebaseMessagingService {

    static final String CHANNEL_ID = "prayer_alerts";
    private static final String CHANNEL_NAME = "Prayer alerts";

    @Override
    public void onNewToken(String token) {
        super.onNewToken(token);
        PushTokenStore.save(this, token);
    }

    @Override
    public void onMessageReceived(RemoteMessage message) {
        super.onMessageReceived(message);

        String title = null;
        String body = null;
        if (message.getNotification() != null) {
            title = message.getNotification().getTitle();
            body = message.getNotification().getBody();
        }
        Map<String, String> data = message.getData();
        if (title == null) {
            title = data.get("title");
        }
        if (body == null) {
            body = data.get("body");
        }
        if (title == null && body == null) {
            return;
        }
        showNotification(title != null ? title : "ImanFitness",
                body != null ? body : "");
    }

    private void showNotification(String title, String body) {
        NotificationManager manager =
                (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) {
            return;
        }
        ensureChannel(manager);

        Intent intent = new Intent(this, MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                this, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        Notification notification = builder
                .setSmallIcon(R.drawable.ic_launcher)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .build();

        // Stable-ish id per message content so repeats replace, not stack.
        int id = (title + "|" + body).hashCode();
        manager.notify(id, notification);
    }

    static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }
        NotificationManager manager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) {
            ensureChannel(manager);
        }
    }

    private static void ensureChannel(NotificationManager manager) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return;
        }
        if (manager.getNotificationChannel(CHANNEL_ID) == null) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, CHANNEL_NAME, NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Prayer-time and Athan alerts");
            channel.enableVibration(true);
            manager.createNotificationChannel(channel);
        }
    }
}
