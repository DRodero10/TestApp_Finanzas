package io.finanzas.rapido;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;

/** Avisos: «¿Apuntar 12,50 € en Mercadona?» y que el lector de pagos está parado. */
final class Notices {
    private static final String CHANNEL = "pagos", CHANNEL_DOWN = "lector", TAG_DOWN = "lector";

    static int id(long t) {
        return (int) (t ^ (t >>> 32));
    }

    /** No se ha podido reconectar el lector: los pagos no se están detectando. */
    static void listenerDown(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL_DOWN, "Problemas al detectar pagos", NotificationManager.IMPORTANCE_DEFAULT));
        nm.notify(TAG_DOWN, 0, new Notification.Builder(c, CHANNEL_DOWN)
            .setSmallIcon(R.drawable.ic_plus)
            .setColor(c.getColor(R.color.accent))
            .setContentTitle("No se están detectando tus pagos")
            .setContentText("Toca para ver cómo arreglarlo")
            .setContentIntent(PendingIntent.getActivity(c, 0, new Intent(c, AlertsActivity.class), PendingIntent.FLAG_IMMUTABLE))
            .setAutoCancel(true)
            .setOnlyAlertOnce(true)
            .build());
    }

    static void listenerOk(Context c) {
        c.getSystemService(NotificationManager.class).cancel(TAG_DOWN, 0);
    }

    static void show(Context c, Store.Item it) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Pagos por apuntar", NotificationManager.IMPORTANCE_LOW));
        Intent no = new Intent(c, DismissReceiver.class).setAction("descartar:" + it.t).putExtra("t", it.t);
        PendingIntent dismiss = PendingIntent.getBroadcast(c, 0, no, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String use = new Store(c).use(it.pkg);
        nm.notify(id(it.t), new Notification.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_plus)
            .setColor(c.getColor(R.color.accent))
            .setContentTitle(it.cents < 0 ? "Has recibido " + Links.euros(it.cents) + (it.place.isEmpty() ? "" : " · " + it.place)
                : "¿Apuntar " + Links.euros(it.cents) + (it.place.isEmpty() ? "" : " en " + it.place) + "?")
            .setContentText(it.cents < 0 && use.equals("normal") ? "Toca para restarlo de un gasto o apuntarlo como ingreso"
                : use.equals("coche") ? "Toca para apuntarlo · Coche"
                : use.equals("ahorros") ? "Toca para apuntarlo · Ahorros" : "Toca para apuntarlo en Finanzas")
            .setContentIntent(OpenActivity.pending(c, it.t))
            .setAutoCancel(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE)
            .addAction(new Notification.Action.Builder((Icon) null, "No apuntar", dismiss).build())
            .build());
    }
}
