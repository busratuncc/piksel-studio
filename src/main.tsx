import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { PreferenceProvider } from './preferences'
import './styles.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><PreferenceProvider><BrowserRouter><App /></BrowserRouter></PreferenceProvider></React.StrictMode>,
)
