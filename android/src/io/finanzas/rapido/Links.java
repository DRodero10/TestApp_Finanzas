package io.finanzas.rapido;

import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.widget.Toast;

import org.json.JSONArray;

import java.util.List;
import java.util.Locale;

/** Abre la web app. Los datos van tras la almohadilla, así que no se envían al servidor de la página. */
final class Links {
    static final String HOME = "https://drodero10.github.io/TestApp_Finanzas/";
    static final int MAX = 60; // pagos por enlace

    static String payments(List<Store.Item> items) {
        JSONArray all = new JSONArray();
        for (Store.Item it : items) all.put(new JSONArray().put(it.t).put(it.cents).put(it.place));
        return "#pagos=" + Uri.encode(all.toString());
    }

    static void open(Context c, String hash) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(HOME + hash)).addCategory(Intent.CATEGORY_BROWSABLE)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        // Desde Android 12 un enlace normal va al navegador: se busca la web app instalada y se abre directamente.
        ResolveInfo app = null;
        for (ResolveInfo r : c.getPackageManager().queryIntentActivities(i, PackageManager.MATCH_ALL))
            if (r.activityInfo.packageName.contains("webapk")) app = r;
        if (app != null) i.setComponent(new ComponentName(app.activityInfo.packageName, app.activityInfo.name));
        try {
            c.startActivity(i);
        } catch (ActivityNotFoundException | SecurityException e) {
            i.setComponent(null);
            try {
                c.startActivity(i);
            } catch (ActivityNotFoundException none) {
                Toast.makeText(c, "No hay navegador para abrir Finanzas", Toast.LENGTH_LONG).show();
            }
        }
    }

    static String euros(long cents) {
        return String.format(new Locale("es", "ES"), "%,.2f €", cents / 100.0);
    }
}
