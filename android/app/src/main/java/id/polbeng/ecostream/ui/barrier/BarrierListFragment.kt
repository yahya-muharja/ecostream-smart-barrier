package id.polbeng.ecostream.ui.barrier

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Toast
import androidx.core.os.bundleOf
import androidx.fragment.app.Fragment
import androidx.fragment.app.viewModels
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.navigation.fragment.findNavController
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import id.polbeng.ecostream.R
import id.polbeng.ecostream.databinding.FragmentBarrierListBinding
import id.polbeng.ecostream.databinding.ItemBarrierBinding
import id.polbeng.ecostream.model.Barrier
import id.polbeng.ecostream.repo.EcoRepository
import id.polbeng.ecostream.util.TokenManager
import kotlinx.coroutines.launch

class BarrierListFragment : Fragment() {

    private var _binding: FragmentBarrierListBinding? = null
    private val binding get() = _binding!!

    private val adapter = BarrierAdapter { barrier ->
        findNavController().navigate(
            R.id.detailFragment,
            bundleOf("deviceId" to barrier.device_id)
        )
    }

    private val viewModel: BarrierListViewModel by viewModels {
        BarrierListViewModel.factory(EcoRepository(TokenManager.from(requireContext())))
    }

    override fun onCreateView(
        inflater: LayoutInflater,
        container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentBarrierListBinding.inflate(inflater, container, false)
        binding.rvBarriers.layoutManager = LinearLayoutManager(requireContext())
        binding.rvBarriers.adapter = adapter
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)
        viewLifecycleOwner.lifecycleScope.launch {
            viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
                viewModel.state.collect { state ->
                    when (state) {
                        is BarrierListViewModel.BarrierListState.Success -> adapter.submit(state.barriers)
                        is BarrierListViewModel.BarrierListState.Error ->
                            Toast.makeText(requireContext(), state.message, Toast.LENGTH_LONG).show()
                        BarrierListViewModel.BarrierListState.Loading -> Unit
                    }
                }
            }
        }
        viewModel.load()
    }

    override fun onDestroyView() {
        super.onDestroyView()
        binding.rvBarriers.adapter = null
        _binding = null
    }

    private class BarrierAdapter(private val onClick: (Barrier) -> Unit) :
        RecyclerView.Adapter<BarrierAdapter.VH>() {

        private val items = mutableListOf<Barrier>()

        fun submit(list: List<Barrier>) {
            items.clear()
            items.addAll(list)
            notifyDataSetChanged()
        }

        inner class VH(val binding: ItemBarrierBinding) : RecyclerView.ViewHolder(binding.root)

        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH =
            VH(ItemBarrierBinding.inflate(LayoutInflater.from(parent.context), parent, false))

        override fun onBindViewHolder(holder: VH, position: Int) {
            val b = items[position]
            holder.binding.tvDeviceId.text = b.device_id
            holder.binding.tvStatus.text = b.capacity_status
            holder.binding.tvStatus.setTextColor(statusColor(b.capacity_status))
            holder.binding.tvCapacity.text =
                "Kapasitas: ${b.capacity_percent}% • ${b.connection_status}"
            holder.binding.root.setOnClickListener { onClick(b) }
        }

        override fun getItemCount(): Int = items.size

        private fun statusColor(s: String): Int = when (s) {
            "NORMAL" -> 0xFF10B981.toInt()
            "WARNING" -> 0xFFF59E0B.toInt()
            else -> 0xFFEF4444.toInt()
        }
    }
}
