"""Manim Community scene template for EDUCATIONAL clips (MIT, local, no LaTeX needed: uses Text, not Tex).
Render:  node studio.mjs clip manim <project> manim_scene.py Explainer [--res 1080,1920]
Then in video.json:  {"type":"clip","src":"clips/Explainer.mp4","say":"..."}   (the voice track comes from the spec, the clip is muted)
Keep each clip <= 12 s. Palette matches the 'dark' / 'neon' styles.
"""
from manim import *

# Vertical (9:16) support: Manim keeps a 14.2x8 landscape frame unless told otherwise -> recompute the width.
if config.pixel_height > config.pixel_width:
    config.frame_width = config.frame_height * config.pixel_width / config.pixel_height  # 4.5 x 8 units

PALETTE = {"bg": "#0B1020", "fg": "#F8FAFC", "a": "#A3E635", "b": "#38BDF8", "c": "#F472B6", "muted": "#94A3B8"}
FONT = "Sans"  # fontconfig generic name; has Cyrillic everywhere. Change to any installed font.


def T(s, size=44, color=PALETTE["fg"], **kw):
    """Text that auto-shrinks to the frame width (never clipped)."""
    t = Text(s, font=FONT, font_size=size, color=color, **kw)
    maxw = config.frame_width * 0.86
    if t.width > maxw:
        t.scale_to_fit_width(maxw)
    return t


class Explainer(Scene):
    def construct(self):
        self.camera.background_color = PALETTE["bg"]
        title = T("Как это работает", 52, PALETTE["a"]).to_edge(UP, buff=0.9)
        self.play(FadeIn(title, shift=DOWN * 0.3), run_time=0.6)  # NOTE: when the clip is used in a captioned 9:16 video, keep the LOWER 35% of the frame empty (captions live there)
        # three-step flow: boxes + arrows, revealed one by one
        steps = ["Идея", "Код", "Видео"]
        boxes = VGroup(*[
            VGroup(RoundedRectangle(corner_radius=0.25, width=3.4, height=1.2, color=col, fill_opacity=0.18), T(s, 40)).arrange(ORIGIN)
            for s, col in zip(steps, [PALETTE["b"], PALETTE["a"], PALETTE["c"]])
        ]).arrange(DOWN if config.frame_height > config.frame_width else RIGHT, buff=0.55).next_to(title, DOWN, buff=0.6)
        if config.frame_height > config.frame_width:
            boxes.scale(0.8)  # vertical: leave the bottom third free for captions
        arrows = VGroup(*[Arrow(boxes[i].get_bottom() if config.frame_height > config.frame_width else boxes[i].get_right(),
                                boxes[i + 1].get_top() if config.frame_height > config.frame_width else boxes[i + 1].get_left(),
                                buff=0.1, color=PALETTE["muted"]) for i in range(len(boxes) - 1)])
        for i, b in enumerate(boxes):
            self.play(FadeIn(b, scale=0.8), run_time=0.5)
            if i < len(arrows):
                self.play(GrowArrow(arrows[i]), run_time=0.3)
        self.play(Indicate(boxes[-1], color=PALETTE["c"]), run_time=0.8)
        self.wait(0.6)
