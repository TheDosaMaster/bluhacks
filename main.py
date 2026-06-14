from flask import Flask, jsonify, request, session
import os
import traceback
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from supabase import create_client

load_dotenv()

client = genai.Client(api_key=os.getenv("GENAI_API_KEY"))
supabase = create_client(os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_KEY"))
app = Flask(__name__)
app.secret_key = os.urandom(24)

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")

# ── JSON API Routes ──

@app.route('/api/auth/signup', methods=['POST'])
def api_signup():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    if not username or not password:
        return jsonify({'error': 'Please enter both username and password.'}), 400
    result = supabase.table('users').select('*').eq('username', username).execute()
    if result.data:
        return jsonify({'error': 'Username already exists!'}), 409
    supabase.table('users').insert({'username': username, 'password': password}).execute()
    session['username'] = username
    return jsonify({'username': username})

@app.route('/api/auth/signin', methods=['POST'])
def api_signin():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    if not username or not password:
        return jsonify({'error': 'Please enter both username and password.'}), 400
    result = supabase.table('users').select('*').eq('username', username).eq('password', password).execute()
    existing_user = result.data[0] if result.data else None
    if not existing_user:
        return jsonify({'error': 'Invalid username or password.'}), 401
    session['username'] = username
    return jsonify({'username': username})

@app.route('/api/auth/google', methods=['POST'])
def api_google_signin():
    if not GOOGLE_CLIENT_ID:
        return jsonify({'error': 'Google OAuth not configured on server.'}), 500
    data = request.get_json()
    credential = data.get('credential')
    if not credential:
        return jsonify({'error': 'No credential provided.'}), 400
    try:
        info = id_token.verify_oauth2_token(credential, google_requests.Request(), GOOGLE_CLIENT_ID)
        email = info.get('email')
        name = info.get('name') or (email.split('@')[0] if email else 'user')
    except ValueError:
        return jsonify({'error': 'Invalid Google token.'}), 401
    except Exception:
        traceback.print_exc()
        return jsonify({'error': 'Google token verification failed.'}), 500
    result = supabase.table('users').select('*').eq('username', name).execute()
    if not result.data:
        supabase.table('users').insert({'username': name, 'password': ''}).execute()
    session['username'] = name
    return jsonify({'username': name})

@app.route('/api/auth/signout', methods=['POST'])
def api_signout():
    session.clear()
    return jsonify({'ok': True})

@app.route('/api/me')
def api_me():
    username = session.get('username')
    if not username:
        return jsonify({'error': 'Not authenticated'}), 401
    return jsonify({'username': username})

@app.route('/api/threads', methods=['GET'])
def api_threads():
    if session.get('username') is None:
        return jsonify({'error': 'Not authenticated'}), 401
    result = supabase.table('threads').select('*, posts(*)').order('id', desc=True).execute()
    return jsonify({'threads': result.data})

@app.route('/api/threads/<int:thread_id>', methods=['GET'])
def api_thread(thread_id):
    if session.get('username') is None:
        return jsonify({'error': 'Not authenticated'}), 401
    result = supabase.table('threads').select('*, posts(*)').eq('id', thread_id).execute()
    if not result.data:
        return jsonify({'error': 'Thread not found'}), 404
    thread_obj = result.data[0]
    thread_obj['gemini_response'] = session.get('gemini_response')
    return jsonify({'thread': thread_obj})

@app.route('/api/threads', methods=['POST'])
def api_create_thread():
    if session.get('username') is None:
        return jsonify({'error': 'Not authenticated'}), 401
    data = request.get_json()
    title = data.get('title')
    description = data.get('description')
    drawing = data.get('whiteboard_data')
    username = session.get('username')
    user_result = supabase.table('users').select('id').eq('username', username).execute()
    if not user_result.data:
        return jsonify({'error': 'User not found'}), 404
    user = user_result.data[0]
    thread_result = supabase.table('threads').insert({'title': title, 'user_id': user['id']}).execute()
    thread = thread_result.data[0]
    supabase.table('posts').insert({'username': username, 'description': description, 'whiteboard_data': drawing, 'thread_id': thread['id']}).execute()
    return jsonify({'thread': thread}), 201

@app.route('/api/threads/<int:thread_id>/reply', methods=['POST'])
def api_reply(thread_id):
    if session.get('username') is None:
        return jsonify({'error': 'Not authenticated'}), 401
    data = request.get_json()
    description = data.get('description', '')
    drawing = data.get('whiteboard_data')
    username = session.get('username')
    supabase.table('posts').insert({'username': username, 'description': description, 'whiteboard_data': drawing, 'thread_id': thread_id}).execute()
    session['gemini_response'] = None
    if "ask gemini" in description.lower():
        result = supabase.table('threads').select('*, posts(*)').eq('id', thread_id).execute()
        thread_obj = result.data[0]
        transcript = ""
        for i in thread_obj['posts']:
            transcript += f"{i['username']} said: {i['description']}\n"
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=f"given the following transcript:{transcript}. Give an appropriate response to them"
        )
        session['gemini_response'] = response.text
    return jsonify({'ok': True})

@app.route('/api/search', methods=['POST'])
def api_search():
    if session.get('username') is None:
        return jsonify({'error': 'Not authenticated'}), 401
    data = request.get_json()
    query = data.get('query')
    if not query:
        return jsonify({'results': []})
    result = supabase.table('threads').select('*, posts(*)').ilike('title', f'%{query}%').order('id', desc=True).execute()
    return jsonify({'results': result.data})

# ── Serve React SPA for production ──

FRONTEND_DIST = Path(__file__).parent / 'frontend' / 'dist'

if FRONTEND_DIST.exists():
    from flask import send_from_directory

    @app.route('/assets/<path:filename>')
    def frontend_assets(filename):
        return send_from_directory(str(FRONTEND_DIST / 'assets'), filename)

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def frontend_spa(path):
        if path.startswith('api/'):
            return jsonify({'error': 'Not found'}), 404
        index = FRONTEND_DIST / 'index.html'
        if index.exists():
            return index.read_text()
        return jsonify({'error': 'Frontend not built'}), 503

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8080)
