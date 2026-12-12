import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setOverwriteOutput(true);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setCrf(18);
// Optional overrides (e.g. in containers): VS_BROWSER=/path/to/chromium  VS_GL=angle|swangle|egl
if (process.env.VS_BROWSER) Config.setBrowserExecutable(process.env.VS_BROWSER);
if (process.env.VS_GL) Config.setChromiumOpenGlRenderer(process.env.VS_GL as 'angle');
