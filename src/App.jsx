import { useEffect, useState } from 'react'
import {
  RecaptchaVerifier,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth'
import { auth, firebaseInitError } from './firebase'
import './App.css'

function App() {
  const [phoneNumber, setPhoneNumber] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [confirmationResult, setConfirmationResult] = useState(null)
  const [currentUser, setCurrentUser] = useState(null)
  const [isCheckingSession, setIsCheckingSession] = useState(() => Boolean(auth))
  const [statusMessage, setStatusMessage] = useState(() =>
    localStorage.getItem('auth_token')
      ? 'Stored token found. Restoring secure session...'
      : 'Enter your number to continue.',
  )
  const [errorMessage, setErrorMessage] = useState('')
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifyingOtp, setVerifyingOtp] = useState(false)
  const [hasLocalToken, setHasLocalToken] = useState(() => Boolean(localStorage.getItem('auth_token')))

  useEffect(() => {
    if (!auth) {
      return () => {}
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user)
      if (user) {
        const token = await user.getIdToken()
        localStorage.setItem('auth_token', token)
        localStorage.setItem(
          'auth_user',
          JSON.stringify({
            uid: user.uid,
            phoneNumber: user.phoneNumber,
          }),
        )
        setStatusMessage('Login successful. You are on the protected dashboard.')
        setErrorMessage('')
      } else {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        setHasLocalToken(false)
      }
      setIsCheckingSession(false)
    })

    return () => {
      unsubscribe()
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear()
        window.recaptchaVerifier = null
      }
    }
  }, [])

  const setupRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'normal',
      })
    }
    return window.recaptchaVerifier
  }

  const validateIndianPhone = (value) => /^\+91\d{10}$/.test(value)

  const maskPhoneNumber = (value) => {
    if (!value || value.length < 6) return value || 'Not available'
    return `${value.slice(0, 3)}******${value.slice(-3)}`
  }

  const sendOtp = async (event) => {
    event.preventDefault()
    if (!validateIndianPhone(phoneNumber)) {
      setErrorMessage('Use valid India format: +91 followed by 10 digits.')
      setStatusMessage('Phone number validation failed.')
      return
    }

    setSendingOtp(true)
    setStatusMessage('Sending OTP...')
    setErrorMessage('')

    try {
      const appVerifier = setupRecaptcha()
      const result = await signInWithPhoneNumber(auth, phoneNumber, appVerifier)
      setConfirmationResult(result)
      setStatusMessage('OTP sent successfully. Please check your phone.')
    } catch (error) {
      setErrorMessage(error.message)
      setStatusMessage('Failed to send OTP.')
    } finally {
      setSendingOtp(false)
    }
  }

  const verifyOtp = async (event) => {
    event.preventDefault()
    if (!confirmationResult) {
      setErrorMessage('Please send OTP first.')
      setStatusMessage('Verification not started.')
      return
    }
    if (!/^\d{6}$/.test(otpCode)) {
      setErrorMessage('OTP should be a 6-digit number.')
      setStatusMessage('Invalid OTP format.')
      return
    }

    setVerifyingOtp(true)
    setErrorMessage('')
    setStatusMessage('Verifying OTP...')
    try {
      await confirmationResult.confirm(otpCode)
      setStatusMessage('Phone verified. Token saved for identification.')
    } catch (error) {
      setErrorMessage(error.message)
      setStatusMessage('OTP verification failed.')
    } finally {
      setVerifyingOtp(false)
    }
  }

  const logout = async () => {
    await signOut(auth)
    setConfirmationResult(null)
    setOtpCode('')
    setStatusMessage('Logged out successfully.')
    setErrorMessage('')
    localStorage.removeItem('auth_token')
    localStorage.removeItem('auth_user')
    setHasLocalToken(false)
  }

  if (isCheckingSession) {
    return (
      <main className="app-shell">
        <section className="card fade-in">
          <p className="eyebrow">Secure Access</p>
          <h1>Phone Auth Dashboard</h1>
          <p className="subtitle">{hasLocalToken ? 'Re-authenticating...' : 'Preparing login...'}</p>
        </section>
      </main>
    )
  }

  if (firebaseInitError) {
    return (
      <main className="app-shell">
        <section className="card fade-in">
          <p className="eyebrow">Configuration</p>
          <h1>Firebase Configuration Required</h1>
          <p className="subtitle">
            Update your <code>.env</code> values and restart <code>npm run dev</code>.
          </p>
          <p className="error-text">{firebaseInitError}</p>
        </section>
      </main>
    )
  }

  return (
    <main className="app-shell">
      {!currentUser ? (
        <section className="card fade-in">
          <p className="eyebrow">Authentication Portal</p>
          <h1>Firebase Phone OTP Auth</h1>
          <p className="subtitle">
            Secure sign-in with India number format and persistent token storage.
          </p>

          <div className="section-card">
            <h2 className="section-title">Step 1: Verify phone number</h2>
            <form onSubmit={sendOtp} className="form-row">
              <label htmlFor="phone">Phone Number (+91XXXXXXXXXX)</label>
              <input
                id="phone"
                type="tel"
                placeholder="+919876543210"
                value={phoneNumber}
                onChange={(event) => setPhoneNumber(event.target.value.trim())}
                required
              />
              <button type="submit" disabled={sendingOtp || verifyingOtp}>
                {sendingOtp ? 'Sending OTP...' : 'Send OTP'}
              </button>
            </form>
          </div>

          <div className="section-card">
            <h2 className="section-title">Step 2: Enter one-time password</h2>
            <form onSubmit={verifyOtp} className="form-row">
              <label htmlFor="otp">Enter 6-digit OTP</label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                value={otpCode}
                onChange={(event) => setOtpCode(event.target.value.trim())}
                required
              />
              <button type="submit" disabled={sendingOtp || verifyingOtp || !confirmationResult}>
                {verifyingOtp ? 'Verifying...' : 'Verify OTP'}
              </button>
            </form>
          </div>

          <div id="recaptcha-container" className="recaptcha"></div>

          <p className={`status ${errorMessage ? 'status-error' : 'status-ok'}`}>{statusMessage}</p>
          {errorMessage ? <p className="error-text">{errorMessage}</p> : null}
        </section>
      ) : (
        <section className="card fade-in">
          <p className="eyebrow">Protected Area</p>
          <h1>Dashboard</h1>
          <p className="subtitle">Protected state: user is authenticated.</p>
          <div className="token-panel">
            <p>
              Signed in phone: <strong>{maskPhoneNumber(currentUser.phoneNumber)}</strong>
            </p>
            <p>
              UID: <code>{currentUser.uid}</code>
            </p>
            <p>
              Token in localStorage: <code>{localStorage.getItem('auth_token') ? 'Stored' : 'Missing'}</code>
            </p>
          </div>
          <button type="button" onClick={logout} className="logout">
            Logout
          </button>
        </section>
      )}
    </main>
  )
}

export default App
