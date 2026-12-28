package io.finanzas.rapido;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Los datos de la app en files/data.json. Se guarda escribiendo un temporal y renombrándolo encima, con la versión
 * anterior en data.json.bak. Un archivo estropeado nunca se pierde: se copia a data.json.danado. Sin nada de Android,
 * para poder probarlo aparte.
 */
final class DataFile {
    /** Dice si un texto es un objeto JSON completo. */
    interface Check {
        boolean isObject(String s);
    }

    private final File data, tmp, bak, bakTmp, dir;
    private final Check check;
    private static int version; // sube con cada guardado, sea de la app o de la ventanita del widget
    private int seen;

    DataFile(File dir, Check check) {
        this.dir = dir;
        this.check = check;
        data = new File(dir, "data.json");
        tmp = new File(dir, "data.json.tmp");
        bak = new File(dir, "data.json.bak");
        bakTmp = new File(dir, "data.json.bak.tmp");
    }

    /** Lo guardado, o "" si no hay nada que se pueda leer. */
    String load() {
        synchronized (DataFile.class) {
            seen = version;
            String s = read(data);
            if (s != null) return s;
            if (data.length() > 0) keepDamaged();
            s = read(bak);
            return s == null ? "" : s;
        }
    }

    /** Si otra pantalla ha guardado desde la última vez que esta leyó o guardó. */
    boolean changed() {
        synchronized (DataFile.class) {
            return seen != version;
        }
    }

    boolean save(String json) {
        if (json == null || !check.isObject(json)) return false;
        synchronized (DataFile.class) {
            try {
                write(tmp, json.getBytes(StandardCharsets.UTF_8));
                if (read(data) != null) {
                    // Copia (no renombrado): data.json existe en todo momento.
                    write(bakTmp, bytes(data));
                    if (!bakTmp.renameTo(bak)) return false;
                } else if (data.length() > 0 && !keepDamaged()) {
                    return false;
                }
                if (!tmp.renameTo(data)) return false;
                seen = ++version;
                return true;
            } catch (IOException e) {
                return false;
            }
        }
    }

    /** El contenido si el archivo existe y es un objeto JSON; si no, null. */
    private String read(File f) {
        try {
            String s = new String(bytes(f), StandardCharsets.UTF_8);
            return check.isObject(s) ? s : null;
        } catch (IOException e) {
            return null;
        }
    }

    /** Pone a salvo data.json antes de que se escriba encima, sin pisar otros estropeados anteriores. */
    private boolean keepDamaged() {
        File to = new File(dir, "data.json.danado");
        try {
            byte[] broken = bytes(data);
            for (int i = 2; to.exists(); i++) {
                if (Arrays.equals(bytes(to), broken)) return true;
                to = new File(dir, "data.json.danado." + i);
            }
            write(to, broken);
            return true;
        } catch (IOException e) {
            // No se puede leer: se aparta entero.
            return data.renameTo(to);
        }
    }

    private static byte[] bytes(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }

    private static void write(File f, byte[] b) throws IOException {
        try (FileOutputStream out = new FileOutputStream(f)) {
            out.write(b);
            out.getFD().sync();
        }
    }
}
