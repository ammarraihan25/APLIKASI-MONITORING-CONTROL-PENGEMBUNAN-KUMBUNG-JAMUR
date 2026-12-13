package com.klp6.smartkumbungjamur

import android.content.ContentValues
import android.content.Intent
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import java.io.File
import java.io.FileOutputStream

class PdfReportPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    return if (name == "PdfReportModule") PdfReportModule(reactContext) else null
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider {
      mapOf(
        "PdfReportModule" to ReactModuleInfo(
          "PdfReportModule",
          PdfReportModule::class.java.name,
          false,
          false,
          false,
          false
        )
      )
    }
  }
}

class PdfReportModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "PdfReportModule"

  @ReactMethod
  fun generatePdf(payload: ReadableMap, promise: Promise) {
    Thread {
      try {
        val pageWidth = 595
        val pageHeight = 842
        val margin = 32f
        val contentWidth = pageWidth - margin * 2

        val doc = PdfDocument()
        var pageNumber = 1
        var pageInfo = PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create()
        var page = doc.startPage(pageInfo)
        var canvas: Canvas = page.canvas
        var y = margin

        val paintBg = Paint()
        val paintText = Paint(Paint.ANTI_ALIAS_FLAG)
        val paintLine = Paint().apply {
          color = Color.parseColor("#E2E8F0")
          strokeWidth = 1f
        }

        fun nextPage() {
          doc.finishPage(page)
          pageNumber++
          pageInfo = PdfDocument.PageInfo.Builder(pageWidth, pageHeight, pageNumber).create()
          page = doc.startPage(pageInfo)
          canvas = page.canvas
          y = margin
        }

        fun ensureSpace(needed: Float) {
          if (y + needed > pageHeight - margin) {
            nextPage()
          }
        }

        fun trunc(text: String, maxLen: Int): String {
          return if (text.length > maxLen) text.substring(0, maxLen - 1) + "…" else text
        }

        paintBg.color = Color.parseColor("#16A34A")
        canvas.drawRoundRect(RectF(margin, y, margin + contentWidth, y + 58f), 10f, 10f, paintBg)

        paintText.color = Color.WHITE
        paintText.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        paintText.textSize = 15f
        canvas.drawText("LAPORAN TANI JAMUR - KUMBUNG JAMUR KLP 6", margin + 14f, y + 24f, paintText)

        paintText.typeface = Typeface.DEFAULT
        paintText.textSize = 10.5f
        val subtitle = payload.getString("subtitle") ?: "Laporan Database Panen & Riwayat Sensor"
        canvas.drawText(subtitle, margin + 14f, y + 42f, paintText)
        y += 70f

        paintBg.color = Color.parseColor("#F8FAF9")
        canvas.drawRoundRect(RectF(margin, y, margin + contentWidth, y + 36f), 8f, 8f, paintBg)
        paintText.color = Color.parseColor("#334155")
        paintText.textSize = 9.5f
        val metaLeft = payload.getString("metaLeft") ?: ""
        val metaRight = payload.getString("metaRight") ?: ""
        canvas.drawText(metaLeft, margin + 12f, y + 15f, paintText)
        canvas.drawText(metaRight, margin + 12f, y + 29f, paintText)
        y += 52f

        val harvestTitle = payload.getString("harvestTitle") ?: "1. Database Panen Harian"
        paintText.color = Color.parseColor("#166534")
        paintText.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        paintText.textSize = 12f
        canvas.drawText(harvestTitle, margin, y, paintText)
        y += 8f
        paintBg.color = Color.parseColor("#BBF7D0")
        canvas.drawRect(margin, y, margin + contentWidth, y + 2f, paintBg)
        y += 10f

        fun drawHarvestHeader() {
          ensureSpace(24f)
          paintBg.color = Color.parseColor("#F1F5F9")
          canvas.drawRect(margin, y, margin + contentWidth, y + 20f, paintBg)
          paintText.color = Color.parseColor("#334155")
          paintText.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
          paintText.textSize = 9.5f
          canvas.drawText("No", margin + 8f, y + 14f, paintText)
          canvas.drawText("Tanggal", margin + 40f, y + 14f, paintText)
          canvas.drawText("Berat", margin + 165f, y + 14f, paintText)
          canvas.drawText("Catatan", margin + 235f, y + 14f, paintText)
          y += 22f
        }

        drawHarvestHeader()
        val harvests: ReadableArray? = if (payload.hasKey("harvests")) payload.getArray("harvests") else null
        if (harvests == null || harvests.size() == 0) {
          ensureSpace(22f)
          paintText.color = Color.parseColor("#64748B")
          paintText.typeface = Typeface.DEFAULT
          paintText.textSize = 9.5f
          canvas.drawText("Belum ada data panen pada periode ini.", margin + 10f, y + 14f, paintText)
          y += 22f
        } else {
          for (i in 0 until harvests.size()) {
            if (y + 20f > pageHeight - margin) {
              nextPage()
              drawHarvestHeader()
            }
            val row = harvests.getMap(i)
            val tanggal = trunc(row?.getString("tanggal") ?: "-", 20)
            val berat = trunc(row?.getString("berat") ?: "0.0 kg", 12)
            val catatan = trunc(row?.getString("catatan") ?: "-", 46)

            paintText.color = Color.parseColor("#0F172A")
            paintText.typeface = Typeface.DEFAULT
            paintText.textSize = 9.5f
            canvas.drawText("${i + 1}", margin + 8f, y + 14f, paintText)
            canvas.drawText(tanggal, margin + 40f, y + 14f, paintText)
            paintText.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
            canvas.drawText(berat, margin + 165f, y + 14f, paintText)
            paintText.typeface = Typeface.DEFAULT
            canvas.drawText(catatan, margin + 235f, y + 14f, paintText)
            y += 19f
            canvas.drawLine(margin, y, margin + contentWidth, y, paintLine)
          }
        }

        y += 20f
        ensureSpace(48f)

        val sensorTitle = payload.getString("sensorTitle") ?: "2. Riwayat Data Sensor"
        paintText.color = Color.parseColor("#166534")
        paintText.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        paintText.textSize = 12f
        canvas.drawText(sensorTitle, margin, y, paintText)
        y += 8f
        paintBg.color = Color.parseColor("#BBF7D0")
        canvas.drawRect(margin, y, margin + contentWidth, y + 2f, paintBg)
        y += 10f

        fun drawSensorHeader() {
          ensureSpace(24f)
          paintBg.color = Color.parseColor("#F1F5F9")
          canvas.drawRect(margin, y, margin + contentWidth, y + 20f, paintBg)
          paintText.color = Color.parseColor("#334155")
          paintText.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
          paintText.textSize = 9.5f
          canvas.drawText("No", margin + 8f, y + 14f, paintText)
          canvas.drawText("Waktu", margin + 40f, y + 14f, paintText)
          canvas.drawText("Suhu", margin + 185f, y + 14f, paintText)
          canvas.drawText("Kelembaban", margin + 250f, y + 14f, paintText)
          canvas.drawText("Status Pompa", margin + 335f, y + 14f, paintText)
          y += 22f
        }

        drawSensorHeader()
        val sensors: ReadableArray? = if (payload.hasKey("sensors")) payload.getArray("sensors") else null
        if (sensors == null || sensors.size() == 0) {
          ensureSpace(22f)
          paintText.color = Color.parseColor("#64748B")
          paintText.typeface = Typeface.DEFAULT
          paintText.textSize = 9.5f
          canvas.drawText("Belum ada riwayat sensor pada periode ini.", margin + 10f, y + 14f, paintText)
          y += 22f
        } else {
          for (i in 0 until sensors.size()) {
            if (y + 20f > pageHeight - margin) {
              nextPage()
              drawSensorHeader()
            }
            val row = sensors.getMap(i)
            val waktu = trunc(row?.getString("waktu") ?: "-", 22)
            val suhu = trunc(row?.getString("suhu") ?: "-", 10)
            val rh = trunc(row?.getString("rh") ?: "-", 10)
            val pompa = trunc(row?.getString("pompa") ?: "SIAGA", 28)

            paintText.color = Color.parseColor("#0F172A")
            paintText.typeface = Typeface.DEFAULT
            paintText.textSize = 9.5f
            canvas.drawText("${i + 1}", margin + 8f, y + 14f, paintText)
            canvas.drawText(waktu, margin + 40f, y + 14f, paintText)
            canvas.drawText(suhu, margin + 185f, y + 14f, paintText)
            canvas.drawText(rh, margin + 250f, y + 14f, paintText)
            canvas.drawText(pompa, margin + 335f, y + 14f, paintText)
            y += 19f
            canvas.drawLine(margin, y, margin + contentWidth, y, paintLine)
          }
        }

        doc.finishPage(page)

        val fileName = payload.getString("fileName") ?: "Laporan_Tani_Jamur.pdf"
        val outFile = File(reactApplicationContext.cacheDir, fileName)
        FileOutputStream(outFile).use { fos ->
          doc.writeTo(fos)
        }
        doc.close()

        var savedDisplayPath = "Download/$fileName"
        try {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val values = ContentValues().apply {
              put(MediaStore.Downloads.DISPLAY_NAME, fileName)
              put(MediaStore.Downloads.MIME_TYPE, "application/pdf")
              put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
            }
            val resolver = reactApplicationContext.contentResolver
            val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            if (uri != null) {
              resolver.openOutputStream(uri)?.use { os ->
                outFile.inputStream().use { ins -> ins.copyTo(os) }
              }
            }
          } else {
            @Suppress("DEPRECATION")
            val dlDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
            if (!dlDir.exists()) dlDir.mkdirs()
            val dlFile = File(dlDir, fileName)
            outFile.copyTo(dlFile, overwrite = true)
            savedDisplayPath = dlFile.absolutePath
          }
        } catch (_: Exception) {
        }

        promise.resolve(savedDisplayPath)

        val activity = reactApplicationContext.currentActivity
        if (activity != null) {
          activity.runOnUiThread {
            try {
              val contentUri = FileProvider.getUriForFile(
                reactApplicationContext,
                reactApplicationContext.packageName + ".SharingFileProvider",
                outFile
              )
              val shareIntent = Intent(Intent.ACTION_SEND).apply {
                type = "application/pdf"
                putExtra(Intent.EXTRA_STREAM, contentUri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
              }
              val chooser = Intent.createChooser(shareIntent, "Simpan / Bagikan Laporan PDF")
              activity.startActivity(chooser)
            } catch (_: Exception) {
            }
          }
        }
      } catch (e: Exception) {
        promise.reject("PDF_ERROR", e.message ?: "Gagal membuat PDF", e)
      }
    }.start()
  }
}
