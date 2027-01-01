package app.eksena.studio;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Handler;
import android.os.Looper;
import java.util.ArrayList;
import java.util.List;

/** Whether there is internet now, and who wants to hear when that changes. */
final class Net {
    interface Ear { void changed(boolean online); }
    private static Net one; private final ConnectivityManager manager; private final List<Ear> ears = new ArrayList<>(); private final Handler ui = new Handler(Looper.getMainLooper()); private boolean online;
    static synchronized Net of(Context c) { if (one == null) one = new Net(c.getApplicationContext()); return one; }
    private Net(Context c) {
        manager = c.getSystemService(ConnectivityManager.class); online = look();
        manager.registerDefaultNetworkCallback(new ConnectivityManager.NetworkCallback() { @Override public void onCapabilitiesChanged(Network n, NetworkCapabilities a) { told(good(a)); } @Override public void onLost(Network n) { told(false); } });
    }
    private static boolean good(NetworkCapabilities a) { return a != null && a.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) && a.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED); }
    private boolean look() { Network n = manager.getActiveNetwork(); return n != null && good(manager.getNetworkCapabilities(n)); }
    boolean online() { return online; }
    void told(boolean now) { ui.post(() -> { if (now == online) return; online = now; for (Ear e : new ArrayList<>(ears)) e.changed(now); }); }
    void hear(Ear e) { ears.add(e); }
    void leave(Ear e) { ears.remove(e); }
}
