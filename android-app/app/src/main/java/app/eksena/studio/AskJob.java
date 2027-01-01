package app.eksena.studio;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Android starts this when there is internet again, also when the app is closed: the questions that waited go to the AI. */
public final class AskJob extends JobService {
    @Override public boolean onStartJob(JobParameters p) { Chats chats = Chats.of(this); if (chats.waiting() == 0) return false; chats.flush(() -> jobFinished(p, chats.waiting() > 0)); return true; }
    @Override public boolean onStopJob(JobParameters p) { return Chats.of(this).waiting() > 0; }
}
