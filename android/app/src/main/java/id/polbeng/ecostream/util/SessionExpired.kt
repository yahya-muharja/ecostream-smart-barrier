package id.polbeng.ecostream.util

import android.content.Intent
import android.widget.Toast
import androidx.fragment.app.Fragment
import id.polbeng.ecostream.repo.SessionExpiredException
import id.polbeng.ecostream.ui.login.LoginActivity

/** Tampilkan pesan error; bila 401 (sesi habis), bersihkan token dan arahkan ke login. */
fun Fragment.showErrorOrLogin(message: String) {
    if (message == SessionExpiredException.MESSAGE) {
        TokenManager.from(requireContext()).clear()
        startActivity(Intent(requireContext(), LoginActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        })
        requireActivity().finish()
    } else {
        Toast.makeText(requireContext(), message, Toast.LENGTH_LONG).show()
    }
}
