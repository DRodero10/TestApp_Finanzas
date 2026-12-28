#!/usr/bin/env bash
# Prueba la lectura de avisos de pago y el guardado de los datos. Solo necesita un JDK.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out/test
javac -encoding UTF-8 -d out/test src/io/finanzas/rapido/Payment.java src/io/finanzas/rapido/DataFile.java \
  test/PaymentTest.java test/DataFileTest.java
java -cp out/test io.finanzas.rapido.PaymentTest
java -cp out/test io.finanzas.rapido.DataFileTest
