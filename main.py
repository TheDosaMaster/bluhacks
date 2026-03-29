from flask import Flask, redirect, render_template,request,session, url_for
from flask_sqlalchemy import SQLAlchemy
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
        existing_user = User.query.filter_by(username=username, password = password).first()
        if existing_user:
            session['username'] = username
            db.session.commit()
            print("The session user is:" , session.get('username'))
            return redirect(url_for('home'))
        
    return render_template('signin.html')
@app.route('/home')
def home():
    if 'username' not in session:
        return redirect(url_for('index'))
    cards = [
        {"id": 1, "name": "John Doe", "desc": "Lorem ipsum blah blah blah"},
        {"id": 2, "name": "Jane Doe", "desc": "Lorem ipsum blah blah blah"},
    ]
    return render_template('home.html', cards=cards, username = session['username'])



if __name__ == '__main__':
    app.run(debug=True)