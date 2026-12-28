package io.finanzas.rapido;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;

/** Widget: añadir un gasto y, si los hay, los pagos detectados que faltan por apuntar. */
public class QuickWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        refresh(c);
    }

    static void refresh(Context c) {
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c, QuickWidget.class), views(c, new Store(c).pending().size()));
    }

    static RemoteViews views(Context c, int n) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget);
        v.setOnClickPendingIntent(R.id.w_add, OpenActivity.pending(c, OpenActivity.NEW));
        v.setOnClickPendingIntent(R.id.w_pending, OpenActivity.pending(c, OpenActivity.PENDING));
        v.setViewVisibility(R.id.w_pending, n > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_pending, n == 1 ? "1 pago por apuntar" : n + " pagos por apuntar");
        return v;
    }
}
