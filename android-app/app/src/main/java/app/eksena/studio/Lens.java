package app.eksena.studio;

import android.annotation.SuppressLint;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Range;
import android.view.View;
import androidx.camera.core.CameraInfo;
import androidx.camera.core.CameraSelector;
import androidx.camera.core.ZoomState;
import androidx.camera.video.FallbackStrategy;
import androidx.camera.video.MediaStoreOutputOptions;
import androidx.camera.video.Quality;
import androidx.camera.video.QualitySelector;
import androidx.camera.video.Recording;
import androidx.camera.video.VideoRecordEvent;
import androidx.camera.view.LifecycleCameraController;
import androidx.camera.view.PreviewView;
import androidx.camera.view.video.AudioConfig;
import androidx.core.content.ContextCompat;
import androidx.lifecycle.Lifecycle;
import androidx.lifecycle.LifecycleOwner;
import androidx.lifecycle.LifecycleRegistry;
import java.util.concurrent.Executor;

/** The camera of the phone, straight from Android: what is recorded is written to the Gallery while it is recorded, so the length is only bound by the storage. */
final class Lens implements Eye, LifecycleOwner {
    private final Context context; private final PreviewView view; private final LifecycleCameraController camera; private final LifecycleRegistry life = new LifecycleRegistry(this); private final Executor main; private Recording recording;
    Lens(Context context) { this.context = context; main = ContextCompat.getMainExecutor(context); view = new PreviewView(context); view.setImplementationMode(PreviewView.ImplementationMode.PERFORMANCE); view.setScaleType(PreviewView.ScaleType.FIT_CENTER); camera = new LifecycleCameraController(context); camera.setPinchToZoomEnabled(true); camera.setTapToFocusEnabled(true); life.setCurrentState(Lifecycle.State.CREATED); }
    @Override public Lifecycle getLifecycle() { return life; }
    @Override public View view() { return view; }

    @Override public void open(boolean front, int lines, Ready then) {
        camera.getInitializationFuture().addListener(() -> {
            if (life.getCurrentState() == Lifecycle.State.DESTROYED) return;
            try {
                CameraSelector want = front ? CameraSelector.DEFAULT_FRONT_CAMERA : CameraSelector.DEFAULT_BACK_CAMERA; if (!camera.hasCamera(want)) want = front ? CameraSelector.DEFAULT_BACK_CAMERA : CameraSelector.DEFAULT_FRONT_CAMERA; if (!camera.hasCamera(want)) { then.then("none"); return; }
                Quality best = lines >= 2160 ? Quality.UHD : lines >= 1080 ? Quality.FHD : Quality.HD; camera.setCameraSelector(want); camera.setEnabledUseCases(LifecycleCameraController.VIDEO_CAPTURE); camera.setVideoCaptureQualitySelector(QualitySelector.from(best, FallbackStrategy.lowerQualityOrHigherThan(best))); view.setController(camera); camera.bindToLifecycle(this); life.setCurrentState(Lifecycle.State.RESUMED); then.then(null);
            } catch (RuntimeException e) { then.then(String.valueOf(e.getMessage())); }
        }, main);
    }
    @Override public boolean both() { try { return camera.hasCamera(CameraSelector.DEFAULT_FRONT_CAMERA) && camera.hasCamera(CameraSelector.DEFAULT_BACK_CAMERA); } catch (RuntimeException e) { return true; /* not known yet */ } }

    // The page has asked for the microphone before this is called.
    @SuppressLint("MissingPermission") @Override public void start(String name, boolean sound, Ear ear) {
        ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, "video/mp4"); if (Build.VERSION.SDK_INT >= 29) v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/Eksena"); else { java.io.File dir = new java.io.File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES), "Eksena"); dir.mkdirs(); v.put(MediaStore.Video.Media.DATA, new java.io.File(dir, name).getPath()); }
        MediaStoreOutputOptions to = new MediaStoreOutputOptions.Builder(context.getContentResolver(), MediaStore.Video.Media.EXTERNAL_CONTENT_URI).setContentValues(v).build();
        recording = camera.startRecording(to, AudioConfig.create(sound), main, (event) -> {
            long ms = event.getRecordingStats().getRecordedDurationNanos() / 1000000, size = event.getRecordingStats().getNumBytesRecorded(); if (event instanceof VideoRecordEvent.Status) { ear.time(ms); return; } if (!(event instanceof VideoRecordEvent.Finalize)) return;
            // It also ends by itself: when the storage is full, or when another app comes in front. What was recorded until then is kept.
            VideoRecordEvent.Finalize f = (VideoRecordEvent.Finalize) event; recording = null; Uri uri = f.getOutputResults().getOutputUri(); int error = f.getError(); boolean kept = !Uri.EMPTY.equals(uri) && ms > 0 && error != VideoRecordEvent.Finalize.ERROR_NO_VALID_DATA && error != VideoRecordEvent.Finalize.ERROR_ENCODING_FAILED && error != VideoRecordEvent.Finalize.ERROR_RECORDER_ERROR;
            ear.done(kept ? uri : null, name, ms, size, error == VideoRecordEvent.Finalize.ERROR_INSUFFICIENT_STORAGE ? "full" : error == VideoRecordEvent.Finalize.ERROR_NO_VALID_DATA ? "short" : kept ? null : "code " + error);
        });
    }
    @Override public void hold(boolean still) { if (recording == null) return; if (still) recording.pause(); else recording.resume(); }
    @Override public void stop() { if (recording != null) recording.stop(); }
    @Override public boolean light(boolean on) { CameraInfo i = camera.getCameraInfo(); if (i == null || !i.hasFlashUnit()) return false; camera.enableTorch(on); return true; }
    @Override public void bright(float part) { CameraInfo i = camera.getCameraInfo(); if (i == null || camera.getCameraControl() == null || !i.getExposureState().isExposureCompensationSupported()) return; Range<Integer> r = i.getExposureState().getExposureCompensationRange(); camera.getCameraControl().setExposureCompensationIndex(Math.round(part < 0 ? -part * r.getLower() : part * r.getUpper())); }
    @Override public void near(float times) { ZoomState z = camera.getZoomState().getValue(); if (z == null) return; camera.setZoomRatio(Math.max(z.getMinZoomRatio(), Math.min(z.getMaxZoomRatio(), times))); }
    @Override public void seen(boolean on) { if (life.getCurrentState() == Lifecycle.State.DESTROYED) return; if (!on) stop(); life.setCurrentState(on ? Lifecycle.State.RESUMED : Lifecycle.State.CREATED); }
    @Override public void close() { stop(); view.setController(null); camera.unbind(); life.setCurrentState(Lifecycle.State.DESTROYED); }
}
