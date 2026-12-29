package io.finanzas.rapido;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;

/** Aviso «¿Apuntar 12,50 € en Mercadona?». */
final class Notices {
    private static final String CHANNEL = "pagos";

    static int id(long t) {
        return (int) (t ^ (t >>> 32));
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
