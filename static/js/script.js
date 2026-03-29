document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    // Handle Login Form Submission
    if (loginForm) {
        loginForm.addEventListener('submit', function (e) {
            const btn = this.querySelector('.login-btn');
            
            // Add a simple loading state
            btn.innerText = "Authenticating...";
            btn.style.opacity = "0.7";
            btn.style.cursor = "not-allowed";
        });
    }

    // Handle Signup Form Validation
    if (signupForm) {
        signupForm.addEventListener('submit', function (e) {
            const password = document.getElementById('password').value;
            
            // Basic client-side check: Password length
            if (password.length < 4) {
                e.preventDefault(); // Stop the form from submitting
                alert("For security, please make your password at least 4 characters long.");
                return;
            }

            const btn = this.querySelector('.signup-btn');
            btn.innerText = "Creating Account...";
        });
    }
});