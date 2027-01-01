package app.eksena.studio;

import android.content.Context;
import android.media.MediaPlayer;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.MediaController;
import android.widget.TextView;
import android.widget.VideoView;

/** A saved video over the whole screen, played by Android itself. */
final class Player extends FrameLayout {
    private final VideoView video;
    Player(Context context, Words words, Videos.One v, Runnable close, Runnable share) {
        super(context); Look look = new Look(context); setBackgroundColor(0xff000000); setClickable(true); video = new VideoView(context); addView(video, new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT, Gravity.CENTER));
        LinearLayout top = look.row(LinearLayout.HORIZONTAL); top.setGravity(Gravity.CENTER_VERTICAL); top.setPadding(look.px(8), look.px(8), look.px(8), look.px(8)); top.setBackgroundColor(0x99000000); ImageView back = look.icon("back", Look.WHITE, 26); back.setContentDescription(words.say("Isara", "Close")); look.tap(back, close); top.addView(back, Look.line(look.px(48), look.px(48))); TextView name = look.text(v.name, 17, Look.WHITE, look.bold); name.setMaxLines(1); name.setEllipsize(android.text.TextUtils.TruncateAt.END); top.addView(name, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1)); ImageView send = look.icon("share", Look.WHITE, 24); send.setContentDescription(words.say("I-share", "Share")); look.tap(send, share); top.addView(send, Look.line(look.px(48), look.px(48))); addView(top, new LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP));
        MediaController keys = new MediaController(context); keys.setAnchorView(video); video.setMediaController(keys); TextView wrong = look.text(words.say("Hindi ma-play ang video na ito.", "This video cannot be played."), 18, Look.WHITE, look.bold); wrong.setVisibility(GONE); addView(wrong, new LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        video.setOnPreparedListener(MediaPlayer::start); video.setOnErrorListener((m, a, b) -> { wrong.setVisibility(VISIBLE); return true; }); video.setVideoURI(v.uri);
    }
    void end() { video.stopPlayback(); }
}
