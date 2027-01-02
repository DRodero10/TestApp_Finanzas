package io.finanzas.rapido;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import java.util.Collections;

/** Botón «No apuntar» del aviso. */
public class DismissReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        long t = i.getLongExtra("t", 0);
        new Store(c).markSent(Collections.singleton(t)); // no se borra: el aviso del banco puede volver a leerse
        c.getSystemService(NotificationManager.class).cancel(Notices.id(t));
        QuickWidget.refresh(c);
    }
}
