import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import Layout from './components/Layout';
import Expenses from './pages/Expenses';
import Categories from './pages/Categories';
import { api } from './api';

// Crearea unei teme personalizate moderne pentru Material UI
const theme = createTheme({
  palette: {
    primary: {
      main: '#2563eb', // Albastru Indigo modern
      light: '#60a5fa',
      dark: '#1d4ed8',
    },
    secondary: {
      main: '#db2777', // Roz vibrant
    },
    background: {
      default: '#f8fafc', // Fundal modern gri/albastru foarte deschis
      paper: '#ffffff',
    },
    text: {
      primary: '#0f172a', // Închis la culoare, text modern (Slate 900)
      secondary: '#475569', // Slate 600
    },
  },
  typography: {
    fontFamily: [
      'Inter',
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    h4: {
      fontWeight: 800,
      letterSpacing: '-0.02em',
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.01em',
    },
    h6: {
      fontWeight: 600,
    },
    button: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
        },
      },
    },
  },
});

function App() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Încarcă datele inițiale la montare EXCLUSIV de pe Backend
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        console.log('Încercare conectare la Backend (port 8000)...');
        const [backendCategories, backendExpenses] = await Promise.all([
          api.getCategories(),
          api.getExpenses()
        ]);
        
        console.log('Datele au fost preluate cu succes de pe Backend!');
        setCategories(backendCategories);
        setExpenses(backendExpenses);
      } catch (err) {
        console.error('Eroare gravă: Gestiunea API a eșuat. Backend server indisponibil.', err);
        setError('Nu s-a putut conecta la serverul Back-end de pe portul 8000. Asigură-te că serverul tău FastAPI rulează și reîncearcă.');
      } finally {
        setIsLoading(false);
      }
    };

    loadInitialData();
  }, []);

  if (isLoading) {
    return null; // Sau un spinner
  }

  if (error) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'Inter, sans-serif' }}>
        <h2 style={{ color: '#ef4444' }}>Eroare Conexiune API</h2>
        <p style={{ color: '#475569', maxWidth: '600px', margin: '16px auto' }}>{error}</p>
        <p style={{ fontSize: '0.85rem', color: '#64748b' }}>Rulează <code>cd expense-tracker-be && uvicorn main:app --reload --port 8000</code> în terminalul back-end.</p>
        <button onClick={() => window.location.reload()} style={{ padding: '10px 20px', fontSize: '1rem', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', marginTop: '16px', fontWeight: 'bold' }}>
          Reîncearcă conectarea
        </button>
      </div>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <Router>
        <Routes>
          <Route
            path="/"
            element={
              <Layout
                categories={categories}
                setCategories={setCategories}
                expenses={expenses}
                setExpenses={setExpenses}
              />
            }
          >
            <Route index element={<Expenses />} />
            <Route path="categorii" element={<Categories />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
