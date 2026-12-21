package id.polbeng.ecostream.ui.about

import android.os.Build
import android.os.Bundle
import android.text.Layout
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.fragment.app.Fragment
import id.polbeng.ecostream.databinding.FragmentTentangAplikasiBinding

class TentangAplikasiFragment : Fragment() {

    private var _binding: FragmentTentangAplikasiBinding? = null
    private val binding get() = _binding!!

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentTentangAplikasiBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        val version = runCatching {
            requireContext().packageManager.getPackageInfo(requireContext().packageName, 0).versionName
        }.getOrNull() ?: "1.0"
        binding.tvVersion.text = "Versi $version • DLH Kabupaten Bengkalis"

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            binding.tvDescription.justificationMode = Layout.JUSTIFICATION_MODE_INTER_WORD
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
