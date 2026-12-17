package id.polbeng.ecostream.repo

import id.polbeng.ecostream.api.RetrofitClient
import id.polbeng.ecostream.model.*
import id.polbeng.ecostream.util.TokenManager
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.toRequestBody
import retrofit2.Response

/** Dilempar saat API membalas 401: token dihapus dan UI wajib kembali ke layar login. */
class SessionExpiredException : Exception(MESSAGE) {
    companion object {
        const val MESSAGE = "Sesi berakhir. Silakan masuk kembali."
    }
}

class EcoRepository(private val tokenManager: TokenManager) {

    private val api = RetrofitClient.service

    private val authHeader: String
        get() = "Bearer ${tokenManager.getToken() ?: ""}"

    private fun requireOk(res: Response<*>, fallback: String) {
        if (res.code() == 401) {
            tokenManager.clear()
            throw SessionExpiredException()
        }
        require(res.isSuccessful) { "$fallback (${res.code()})" }
    }

    suspend fun login(email: String, password: String): Result<AuthResponse> = runCatching {
        val res = api.login(LoginRequest(email, password))
        require(res.isSuccessful) { "Email atau password salah (${res.code()})" }
        res.body() ?: error("Respons login kosong")
    }

    suspend fun getBarriers(): Result<List<Barrier>> = runCatching {
        val res = api.getBarriers(authHeader)
        requireOk(res, "Gagal memuat barrier")
        res.body()?.data ?: emptyList()
    }

    suspend fun getBarrierDetail(id: String): Result<BarrierDetail> = runCatching {
        val res = api.getBarrier(id, authHeader)
        requireOk(res, "Gagal memuat detail")
        res.body()?.data ?: error("Detail kosong")
    }

    suspend fun getTelemetry(id: String, range: String = "24h"): Result<List<Telemetry>> = runCatching {
        val res = api.getTelemetry(id, range, authHeader)
        requireOk(res, "Gagal memuat telemetri")
        res.body()?.data ?: emptyList()
    }

    suspend fun getOpenAlerts(): Result<List<Alert>> = runCatching {
        val res = api.getAlerts("OPEN", authHeader)
        requireOk(res, "Gagal memuat alert")
        res.body()?.data ?: emptyList()
    }

    suspend fun getAllAlerts(): Result<List<Alert>> = runCatching {
        val res = api.getAllAlerts(authHeader)
        requireOk(res, "Gagal memuat alert")
        res.body()?.data ?: emptyList()
    }

    suspend fun patchAlert(alertId: String, status: String): Result<Alert> = runCatching {
        val res = api.patchAlert(alertId, authHeader, AlertPatchRequest(status))
        requireOk(res, "Gagal memperbarui alert")
        res.body()?.data ?: error("Respons alert kosong")
    }

    suspend fun uploadPhoto(bytes: ByteArray, filename: String, mime: String): Result<String> = runCatching {
        val body = bytes.toRequestBody(mime.toMediaTypeOrNull())
        val part = MultipartBody.Part.createFormData("photo", filename, body)
        val res = api.uploadPhoto(part, authHeader)
        requireOk(res, "Gagal mengunggah foto")
        res.body()?.url ?: error("Respons unggah kosong")
    }

    suspend fun postEvacuation(req: EvacuationRequest): Result<EvacuationResponse> = runCatching {
        val res = api.postEvacuation(authHeader, req)
        requireOk(res, "Gagal mengirim evakuasi")
        res.body() ?: error("Respons evakuasi kosong")
    }
}
