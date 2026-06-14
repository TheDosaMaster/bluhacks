import { GoogleLogin, CredentialResponse } from '@react-oauth/google'
import { googleSignIn } from '../api'

interface Props {
  onSuccess: (username: string) => void
}

export default function GoogleSignIn({ onSuccess }: Props) {
  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    try {
      const data = await googleSignIn(credentialResponse.credential!)
      onSuccess(data.username)
    } catch {
      alert('Google sign-in failed')
    }
  }

  return (
    <div className="google-btn-wrapper">
      <GoogleLogin
        onSuccess={handleGoogleSuccess}
        onError={() => alert('Google sign-in failed')}
        size="large"
        shape="rectangular"
        theme="filled_black"
        text="signin_with"
      />
    </div>
  )
}
