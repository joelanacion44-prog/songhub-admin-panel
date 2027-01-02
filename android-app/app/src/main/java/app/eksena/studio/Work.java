package app.eksena.studio;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/** Work beside the screen. After the screen has gone, what still comes is left out: Android may close a screen and make it again at any moment, and that must not end the app. */
final class Work {
    static ExecutorService of(int threads) { return new ThreadPoolExecutor(threads, threads, 0, TimeUnit.MILLISECONDS, new LinkedBlockingQueue<>(), new ThreadPoolExecutor.DiscardPolicy()); }
    private Work() { }
}
