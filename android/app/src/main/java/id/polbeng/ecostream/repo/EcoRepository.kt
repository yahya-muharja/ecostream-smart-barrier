package id.polbeng.ecostream.repo

import id.polbeng.ecostream.api.RetrofitClient
import id.polbeng.ecostream.model.*
import id.polbeng.ecostream.util.TokenManager

class EcoRepository(private val tokenManager: TokenManager) {

    private val api = RetrofitClient.service

    private val authHeader: String
        get() = "Bearer ${tokenManager.getToken() ?: ""}"

    suspend fun login(email: String, password: String): Result<AuthResponse> = runCatching {
        val res = api.login(LoginRequest(email, password))
        require(res.isSuccessful) { "Email atau password salah (${res.code()})" }
        res.body() ?: error("Respons login kosong")
    }

    suspend fun getBarriers(): Result<List<Barrier>> = runCatching {
        val res = api.getBarriers(authHeader)
        require(res.isSuccessful) { "Gagal memuat barrier (${res.code()})" }
        res.body()?.data ?: emptyList()
    }

    suspend fun getBarrierDetail(id: String): Result<BarrierDetail> = runCatching {
        val res = api.getBarrier(id, authHeader)
        require(res.isSuccessful) { "Gagal memuat detail (${res.code()})" }
        res.body()?.data ?: error("Detail kosong")
    }

    suspend fun getTelemetry(id: String, range: String = "24h"): Result<List<Telemetry>> = runCatching {
        val res = api.getTelemetry(id, range, authHeader)
        require(res.isSuccessful) { "Gagal memuat telemetri (${res.code()})" }
        res.body()?.data ?: emptyList()
    }

    suspend fun getOpenAlerts(): Result<List<Alert>> = runCatching {
        val res = api.getAlerts("OPEN", authHeader)
        require(res.isSuccessful) { "Gagal memuat alert (${res.code()})" }
        res.body()?.data ?: emptyList()
    }

    suspend fun postEvacuation(req: EvacuationRequest): Result<EvacuationResponse> = runCatching {
        val res = api.postEvacuation(authHeader, req)
        require(res.isSuccessful) { "Gagal mengirim evakuasi (${res.code()})" }
        res.body() ?: error("Respons evakuasi kosong")
    }
}
