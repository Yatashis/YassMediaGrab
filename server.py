import os
import re
import shutil
import tempfile
from flask import Flask, request, send_from_directory, jsonify, Response
import yt_dlp

# Use system ffmpeg if available, otherwise bundled
FFMPEG_PATH = shutil.which('ffmpeg')
if not FFMPEG_PATH:
    import imageio_ffmpeg
    FFMPEG_PATH = imageio_ffmpeg.get_ffmpeg_exe()

app = Flask(__name__, static_folder='.', static_url_path='')


@app.after_request
def add_cors(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    return response

# ── Static files ────────────────────────────────────────────────────────────────

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def static_proxy(path):
    return send_from_directory('.', path)

# ── Helpers ──────────────────────────────────────────────────────────────────────

def format_duration(seconds):
    if not seconds:
        return None
    seconds = int(seconds)
    h, m, s = seconds // 3600, (seconds % 3600) // 60, seconds % 60
    if h:
        return f"{h}:{m:02d}:{s:02d}"
    return f"{m}:{s:02d}"


def build_formats(info):
    formats = []
    seen = set()
    raw_formats = info.get('formats') or []

    # VIDEO formats
    for f in reversed(raw_formats):
        vcodec = f.get('vcodec', 'none')
        height = f.get('height')
        if vcodec and vcodec != 'none' and height:
            label = f"{height}p"
            if ('video', label) in seen:
                continue
            seen.add(('video', label))
            formats.append({
                'formatId': f.get('format_id', ''),
                'type': 'video',
                'quality': label,
                'extension': f.get('ext', 'mp4'),
                'filesize': f.get('filesize') or f.get('filesize_approx'),
            })

    # AUDIO formats
    for bitrate in [320, 192, 128]:
        formats.append({
            'formatId': f'audio-{bitrate}',
            'type': 'audio',
            'quality': f'{bitrate}kbps',
            'extension': 'mp3',
            'filesize': None,
        })

    # THUMBNAIL as image
    thumbnail = info.get('thumbnail')
    if thumbnail:
        formats.append({
            'formatId': 'thumbnail',
            'type': 'image',
            'quality': 'Thumbnail',
            'extension': 'jpg',
            'filesize': None,
            'url': thumbnail,
        })

    return formats


# ── /api/info ────────────────────────────────────────────────────────────────────

@app.route('/api/info', methods=['POST'])
def api_info():
    data = request.get_json()
    url = data.get('url') if data else None
    if not url:
        return jsonify({'success': False, 'error': 'No URL provided'}), 400

    try:
        with yt_dlp.YoutubeDL({'quiet': True, 'no_warnings': True, 'skip_download': True}) as ydl:
            info = ydl.extract_info(url, download=False)
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 400

    result = {
        'title': info.get('title', 'Unknown'),
        'thumbnail': info.get('thumbnail'),
        'uploader': info.get('uploader') or info.get('channel'),
        'viewCount': info.get('view_count'),
        'durationFormatted': format_duration(info.get('duration')),
        'formats': build_formats(info),
    }
    return jsonify({'success': True, 'data': result})


# ── /api/download ────────────────────────────────────────────────────────────────

@app.route('/api/download', methods=['POST'])
def api_download():
    data = request.get_json()
    url = data.get('url') if data else None
    fmt_type = data.get('format', 'video')
    quality = data.get('quality', 'best')

    if not url:
        return jsonify({'error': 'No URL provided'}), 400

    bitrate = re.search(r'(\d+)', quality).group(1) if re.search(r'(\d+)', quality) and fmt_type == 'audio' else '192'
    height = re.search(r'(\d+)', quality).group(1) if re.search(r'(\d+)', quality) and fmt_type == 'video' else None

    if fmt_type == 'audio':
        ext = 'mp3'
        mime = 'audio/mpeg'
    else:
        ext = 'mp4'
        mime = 'video/mp4'

    with tempfile.NamedTemporaryFile(suffix=f'.{ext}', delete=False) as tmp:
        tmp_path = tmp.name

    if fmt_type == 'audio':
        ydl_opts = {
            'format': 'bestaudio/best',
            'quiet': True,
            'no_warnings': True,
            'outtmpl': tmp_path.replace('.mp3', ''),
            'ffmpeg_location': FFMPEG_PATH,
            'postprocessors': [{
                'key': 'FFmpegExtractAudio',
                'preferredcodec': 'mp3',
                'preferredquality': bitrate,
            }],
        }
    else:
        fmt_str = (
            f'bestvideo[height<={height}]+bestaudio/best[height<={height}]/best'
            if height else 'bestvideo+bestaudio/best'
        )
        ydl_opts = {
            'format': fmt_str,
            'quiet': True,
            'no_warnings': True,
            'outtmpl': tmp_path,
            'ffmpeg_location': FFMPEG_PATH,
            'merge_output_format': 'mp4',
        }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)

        title = re.sub(r'[^\w\s-]', '', info.get('title', 'media'))[:60].strip()
        filename = f"{title}.{ext}"

        # yt-dlp may adjust the extension; find the actual output file
        actual = tmp_path
        base = tmp_path.replace(f'.{ext}', '')
        for candidate_ext in [ext, 'mp3', 'm4a', 'webm', 'mp4', 'opus', 'ogg']:
            candidate = base + f'.{candidate_ext}'
            if os.path.exists(candidate) and os.path.getsize(candidate) > 0:
                actual = candidate
                filename = f"{title}.{candidate_ext}"
                break

        def generate():
            with open(actual, 'rb') as f:
                while True:
                    chunk = f.read(8192)
                    if not chunk:
                        break
                    yield chunk
            os.unlink(actual)

        return Response(
            generate(),
            mimetype=mime,
            headers={'Content-Disposition': f'attachment; filename="{filename}"'}
        )
    except Exception as e:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        return jsonify({'error': str(e)}), 500


# ── Stub auth / history so frontend doesn't crash ────────────────────────────────

@app.route('/api/auth/verify', methods=['GET', 'POST'])
def auth_verify():
    return jsonify({'success': False, 'error': 'Not implemented'}), 401

@app.route('/api/auth/login', methods=['POST'])
def auth_login():
    return jsonify({'success': False, 'error': 'Not implemented'}), 401

@app.route('/api/auth/register', methods=['POST'])
def auth_register():
    return jsonify({'success': False, 'error': 'Not implemented'}), 501

@app.route('/api/auth/logout', methods=['POST'])
def auth_logout():
    return jsonify({'success': True})

@app.route('/api/history', methods=['GET'])
def history():
    return jsonify({'success': True, 'data': []})

@app.route('/api/history/delete', methods=['POST'])
def history_delete():
    return jsonify({'success': True})

@app.route('/api/history/clear', methods=['POST'])
def history_clear():
    return jsonify({'success': True})


# ── Run ──────────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 3000))
    app.run(host='0.0.0.0', port=port, debug=True)
