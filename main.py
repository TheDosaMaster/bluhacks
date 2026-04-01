from flask import Flask, abort, redirect, render_template, request, session, url_for
from flask_sqlalchemy import SQLAlchemy
import os
from dotenv import load_dotenv
from google import genai

from sqlalchemy.dialects.mysql import MEDIUMTEXT, LONGTEXT
load_dotenv()

client = genai.Client(api_key=os.getenv("GENAI_API_KEY"))
app = Flask(__name__, template_folder='templates')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///users.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
 
db = SQLAlchemy(app)
app.secret_key = os.urandom(24)
 
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password = db.Column(db.String(120), nullable=False)
 
class Post(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    thread_id = db.Column(db.Integer, db.ForeignKey('thread.id'), nullable=False)
    username = db.Column(db.String(80), nullable=False)
    whiteboard_data = db.Column(LONGTEXT, nullable=False)
    description = db.Column(db.Text, nullable=True)
 
class Thread(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    posts = db.relationship('Post', backref='thread', lazy=True)
 
with app.app_context():
    db.create_all()
 
@app.route('/')
def index():
    return render_template('signin.html')
 
@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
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
        if not username or not password:
            return render_template('signin.html', error="Please enter both username and password.")
        existing_user = User.query.filter_by(username=username, password=password).first()
        if existing_user:
            session['username'] = username
            return redirect(url_for('home'))
    return render_template('signin.html')
 
@app.route('/drawing')
def drawing():
    if session.get('username') is None:
        return redirect(url_for('index'))
    return render_template('drawing.html', username=session['username'], threadingswitch="create_thread")
 
@app.route('/home')
def home():
    if session.get('username') is None:
        return redirect(url_for('index'))
    
    threads = Thread.query.order_by(Thread.id.desc()).all()
    return render_template('home.html', threads=threads, username=session['username'])
 
@app.route('/replymethod')
def replymethod():
    if session.get('username') is None:
        return redirect(url_for('index'))
    
    
    thread_id = request.args.get('thread_id')
    threadingswitch = f"reply/{thread_id}"
    thread_obj = Thread.query.get_or_404(int(thread_id))
    op_drawing = thread_obj.posts[0].whiteboard_data if thread_obj.posts and thread_obj.posts[0].whiteboard_data else None
    return render_template('drawing.html', username=session['username'], threadingswitch=threadingswitch, op_drawing=op_drawing)
 
@app.route('/thread/<int:thread_id>')
def thread(thread_id):
    if session.get('username') is None:
        return redirect(url_for('index'))
    thread_obj = Thread.query.get_or_404(thread_id)
    return render_template('thread.html', thread=thread_obj, username=session['username'],gemini_response=session.get('gemini_response'))
 
@app.route('/create_thread', methods=['POST'])
def create_thread():
    if session.get('username') is None:
        return redirect(url_for('index'))
    title = request.form.get('title')
    description = request.form.get('description')
    drawing = request.form.get('whiteboard_data')
    username = session.get('username')
    user = User.query.filter_by(username=username).first()
    new_thread = Thread(title=title, user_id=user.id)
    new_post = Post(username=username, description=description, whiteboard_data=drawing, thread=new_thread)
    db.session.add(new_thread)
    db.session.add(new_post)
    db.session.commit()
    return redirect(url_for('thread', thread_id=new_thread.id))
 
@app.route('/reply/<int:thread_id>', methods=['POST'])
def reply(thread_id):
    if session.get('username') is None:
        return redirect(url_for('index'))
    thread = Thread.query.get_or_404(thread_id)
    description = request.form.get('description')
    drawing = request.form.get('whiteboard_data')
    username = session.get('username')
    new_post = Post(username=username, description=description, whiteboard_data=drawing, thread=thread)
    db.session.add(new_post)
    db.session.commit()
    session['gemini_response'] = None
    if "ask gemini" in description:
        transcript = ""
        for i in thread.posts:
            transcript += f"{i.username} said: {i.description}\n"
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=f"given the following transcript:{transcript}. Give an appropriate response to them"
        )
        session['gemini_response'] = response.text
        
    return redirect(url_for('thread', thread_id=thread_id))
@app.route('/signout')
def signout():
    session.clear()
    return redirect(url_for('index'))
 
if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8080)