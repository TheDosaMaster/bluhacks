from flask import Flask, render_template
from flask_socketio import SocketIO, emit

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*")

@app.route('/')
def index():
    return render_template('drawing.html')

@socketio.on('draw')
def handle_draw(data):
    # Broadcast the drawing coordinates to everyone else
    emit('draw', data, broadcast=True, include_self=False)

if __name__ == '__main__':
    socketio.run(app, debug=True, host='0.0.0.0', port = 8080)