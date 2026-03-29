from flask import Flask, abort, redirect, render_template,request,session, url_for
from flask_sqlalchemy import SQLAlchemy
from base64 import b64encode, b64decode
import os
#from google import genai
app = Flask(__name__, template_folder='templates')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///users.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

app.secret_key = os.urandom(24)
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(120), nullable=False)
class Thread(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    whiteboard_data = db.Column(db.Text, nullable=True)
    description = db.Column(db.Text, nullable=True)


with app.app_context():
    db.create_all()
print(db)

@app.route('/')
def index():
    return render_template('signin.html')
@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        print(username)
        if not username or not password: 
            return render_template('signup.html', error="Please enter both username and password.")
        user_exists = User.query.filter_by(username=username).first()
        if user_exists:
            return render_template('signup.html', error="Username already exists!")
        new_user = User(username=username, password=password)
        db.session.add(new_user)
        db.session.commit()
        session['username'] = username
        return redirect(url_for('home'))
    return render_template('signup.html')
@app.route('/signin', methods=['GET', 'POST'])
def signin():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        print(username)
        if not username or not password: 
            return render_template('signin.html', error="Please enter both username and password.")
        existing_user = User.query.filter_by(username=username, password = password).first()
        if existing_user:
            session['username'] = username
            db.session.commit()
            
            print("The session user is:" , session.get('username'))
            return redirect(url_for('home'))
        
    return render_template('signin.html')
@app.route('/home')
def home():

    if session.get('username') is None:
        return redirect(url_for('index'))
    
    threads = get_threads()
    return render_template('home.html', threads=threads, username = session['username'])

@app.route('/thread/<int:thread_id>')
def thread(thread_id):
    if session.get('username') is None:
         return redirect(url_for('index'))
    threads = get_threads()
    thread = next((t for t in threads if t["id"] == thread_id), None)
    if thread is None:
        abort(404)
    return render_template('thread.html', thread = thread, username = session['username'])


def get_threads():
    return [
        {"id": 1, "op": "John Doe", "title": "Lorem ipsum blah blah blah", "posts":[
            {"id": 1, "user": "John Doe", "text": "Hear the sound of the falling rain"},
            {"id": 2, "user": "Jane Doe", "text": "Comin down like an armageddon flame"},]}, 
        ]



if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8080)