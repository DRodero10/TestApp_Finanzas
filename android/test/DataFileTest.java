package io.finanzas.rapido;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/** Pruebas sin dependencias: ./test.sh */
public class DataFileTest {
    static int bad;
    static File dir;

    static void eq(String what, Object got, Object expected) {
        if (!String.valueOf(got).equals(String.valueOf(expected))) {
            bad++;
            System.out.println("MAL " + what + " → " + got + " (esperado " + expected + ")");
        }
    }

    static void put(String name, String s) throws Exception {
        Files.write(new File(dir, name).toPath(), s.getBytes(StandardCharsets.UTF_8));
    }

    static String get(String name) throws Exception {
        File f = new File(dir, name);
        return f.exists() ? new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8) : "-";
    }

    public static void main(String[] a) throws Exception {
        dir = Files.createTempDirectory("datos").toFile();
        // En la app comprueba org.json; aquí basta con las llaves de apertura y cierre.
        DataFile d = new DataFile(dir, s -> s.startsWith("{") && s.endsWith("}"));
        eq("vacío", d.load(), "");
        eq("guardar", d.save("{1ñ}"), true);
        eq("leer", d.load(), "{1ñ}");
        eq("guardar 2", d.save("{2}"), true);
        eq("copia anterior", get("data.json.bak"), "{1ñ}");
        eq("rechaza vacío", d.save(""), false);
        eq("rechaza basura", d.save("hola"), false);
        eq("rechaza null", d.save(null), false);
        eq("intacto", d.load(), "{2}");

        put("data.json", "{roto");
        eq("corrupto usa la copia", d.load(), "{1ñ}");
        eq("corrupto se conserva", get("data.json.danado"), "{roto");
        d.load();
        eq("sin duplicados", get("data.json.danado.2"), "-");
        eq("guardar sobre corrupto", d.save("{3}"), true);
        eq("la copia buena no se pisa", get("data.json.bak"), "{1ñ}");

        put("data.json", "otra vez mal");
        eq("guardar sin leer antes", d.save("{4}"), true);
        eq("el primero sigue", get("data.json.danado"), "{roto");
        eq("el segundo también", get("data.json.danado.2"), "otra vez mal");

        new File(dir, "data.json").delete();
        eq("falta usa la copia", d.load(), "{1ñ}");
        put("data.json", "");
        eq("vacío usa la copia", d.load(), "{1ñ}");

        DataFile otra = new DataFile(dir, s -> s.startsWith("{") && s.endsWith("}"));
        otra.load();
        eq("nadie ha guardado", d.changed() + " " + otra.changed(), "false false");
        otra.save("{2}");
        eq("ha guardado la otra", d.changed() + " " + otra.changed(), "true false");
        d.load();
        eq("ya leído", d.changed(), false);
        System.out.println(bad == 0 ? "OK" : bad + " fallos");
        System.exit(bad == 0 ? 0 : 1);
    }
}
