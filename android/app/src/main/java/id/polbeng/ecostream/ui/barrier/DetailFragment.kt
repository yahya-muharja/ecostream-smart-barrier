package id.polbeng.ecostream.ui.barrier

import android.graphics.Color
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.github.mikephil.charting.components.XAxis
import com.github.mikephil.charting.data.Entry
import com.github.mikephil.charting.data.LineData
import com.github.mikephil.charting.data.LineDataSet
import com.github.mikephil.charting.formatter.ValueFormatter
import id.polbeng.ecostream.databinding.FragmentDetailBinding
import id.polbeng.ecostream.model.BarrierDetail
import id.polbeng.ecostream.model.Telemetry
import id.polbeng.ecostream.repo.EcoRepository
import id.polbeng.ecostream.util.TokenManager
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Locale

class DetailFragment : Fragment() {

    private var _binding: FragmentDetailBinding? = null
    private val binding get() = _binding!!

    private var labels: List<String> = emptyList()
    private var hasOpenAlert: Boolean = false

    private val deviceId: String by lazy {
        requireArguments().getString("deviceId") ?: ""
    }

    private val viewModel: DetailViewModel by viewModels {
        DetailViewModel.factory(EcoRepository(TokenManager.from(requireContext())))
    }

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentDetailBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        setupChart()

        binding.btnEvacuate.setOnClickListener { submit() }

        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                launch {
                    viewModel.state.collect { state ->
                        when (state) {
                            is DetailViewModel.DetailState.Success ->
                                bind(state.barrier, state.telemetry, state.hasOpenAlert)
                            is DetailViewModel.DetailState.Error ->
                                Toast.makeText(requireContext(), state.message, Toast.LENGTH_LONG).show()
                            DetailViewModel.DetailState.Loading -> Unit
                        }
                    }
                }
                launch {
                    viewModel.submit.collect { s ->
                        if (s is DetailViewModel.SubmitState.Sending) {
                            binding.btnEvacuate.isEnabled = false
                            binding.btnEvacuate.text = "Mengirim..."
                        } else {
                            binding.btnEvacuate.isEnabled = true
                            binding.btnEvacuate.text = "Kirim Evakuasi"
                        }
                        when (s) {
                            is DetailViewModel.SubmitState.Sent -> {
                                Toast.makeText(requireContext(), "Evakuasi terkirim", Toast.LENGTH_LONG).show()
                                clearForm()
                                viewModel.resetSubmit()
                            }
                            is DetailViewModel.SubmitState.Failed ->
                                Toast.makeText(requireContext(), s.message, Toast.LENGTH_LONG).show()
                            else -> Unit
                        }
                    }
                }
            }
        }
        viewModel.load(deviceId)
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }

    private fun setupChart() {
        binding.chartTelemetry.apply {
            description.isEnabled = false
            setTouchEnabled(true)
            setDragEnabled(true)
            setScaleEnabled(false)
            setPinchZoom(false)
            setDrawGridBackground(false)
            axisRight.isEnabled = false
            axisLeft.apply {
                axisMinimum = 0f
                axisMaximum = 100f
                textColor = Color.parseColor("#64748B")
                gridColor = Color.parseColor("#E2E8F0")
            }
            xAxis.apply {
                position = XAxis.XAxisPosition.BOTTOM
                textColor = Color.parseColor("#64748B")
                granularity = 1f
                valueFormatter = object : ValueFormatter() {
                    override fun getAxisLabel(value: Float, axis: com.github.mikephil.charting.components.AxisBase?): String =
                        labels.getOrNull(value.toInt()) ?: ""
                }
            }
            legend.isEnabled = false
        }
    }

    private fun bind(barrier: BarrierDetail, telemetry: List<Telemetry>, openAlert: Boolean) {
        hasOpenAlert = openAlert
        binding.tvDeviceId.text = barrier.device_id
        binding.tvStatus.text = barrier.capacity_status
        binding.tvStatus.setTextColor(statusColor(barrier.capacity_status))
        binding.tvCapacity.text =
            "Kapasitas: ${barrier.capacity_percent}% • ${barrier.connection_status}"

        if (binding.etBefore.text.isNullOrBlank()) {
            binding.etBefore.setText(barrier.capacity_percent.toString())
        }

        labels = telemetry.map { t ->
            runCatching {
                val inFmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.getDefault())
                val outFmt = SimpleDateFormat("HH:mm", Locale.getDefault())
                outFmt.format(inFmt.parse(t.recorded_at)!!)
            }.getOrDefault("")
        }

        val entries = telemetry.mapIndexed { i, t ->
            Entry(i.toFloat(), t.capacity_percent.toFloat())
        }
        val set = LineDataSet(entries, "Kapasitas (%)").apply {
            color = Color.parseColor("#0D9488")
            setDrawCircles(false)
            lineWidth = 2.5f
            mode = LineDataSet.Mode.CUBIC_BEZIER
            setDrawValues(false)
        }
        binding.chartTelemetry.data = LineData(set)
        binding.chartTelemetry.invalidate()

        if (!openAlert) {
            binding.btnEvacuate.isEnabled = false
            binding.btnEvacuate.text = "Tidak ada alert OPEN"
        }
    }

    private fun submit() {
        val weight = binding.etWeight.text?.toString()?.toDoubleOrNull()
        val before = binding.etBefore.text?.toString()?.toDoubleOrNull()
        val after = binding.etAfter.text?.toString()?.toDoubleOrNull()

        if (weight == null || before == null || after == null) {
            Toast.makeText(requireContext(), "Isi berat, kapasitas sebelum, dan sesudah", Toast.LENGTH_SHORT).show()
            return
        }
        viewModel.submitEvacuation(
            deviceId = deviceId,
            weight = weight,
            before = before,
            after = after,
            notes = binding.etNotes.text?.toString().orEmpty()
        )
    }

    private fun clearForm() {
        binding.etWeight.setText("")
        binding.etAfter.setText("")
        binding.etNotes.setText("")
    }

    private fun statusColor(s: String): Int = when (s) {
        "NORMAL" -> Color.parseColor("#10B981")
        "WARNING" -> Color.parseColor("#F59E0B")
        else -> Color.parseColor("#EF4444")
    }
}
