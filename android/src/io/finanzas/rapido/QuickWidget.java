package io.finanzas.rapido;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

/** Widget: una barra para apuntar un gasto (o solo un botón, si se encoge) y los pagos detectados por apuntar. */
public class QuickWidget extends AppWidgetProvider {
    private static final int SMALL = 150; // dp: por debajo no cabe la barra

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        PaymentListener.reconnect(c);
        for (int id : ids) update(c, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        update(c, m, id);
    }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, QuickWidget.class))) update(c, m, id);
    }

    private static void update(Context c, AppWidgetManager m, int id) {
        int width = m.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        m.updateAppWidget(id, views(c, new Store(c).pending().size(), width > 0 && width < SMALL));
    }

    static RemoteViews views(Context c, int n, boolean small) {
        RemoteViews v = new RemoteViews(c.getPackageName(), small ? R.layout.widget_small : R.layout.widget);
        v.setOnClickPendingIntent(R.id.w_add, OpenActivity.pending(c, OpenActivity.NEW));
        v.setOnClickPendingIntent(R.id.w_pending, OpenActivity.pending(c, OpenActivity.PENDING));
        v.setViewVisibility(R.id.w_pending, n > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_pending, small ? (n > 9 ? "9+" : "" + n) : n + " por apuntar");
        v.setContentDescription(R.id.w_pending, n == 1 ? "1 pago por apuntar" : n + " pagos por apuntar");
        return v;
    }
}
