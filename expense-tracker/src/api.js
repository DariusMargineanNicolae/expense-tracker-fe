const API_BASE_URL = 'http://localhost:8000';

const colors = [
  '#4caf50', '#2196f3', '#ff9800', '#9c27b0', '#e91e63', 
  '#f44336', '#00bcd4', '#3f51b5', '#ffeb3b', '#607d8b'
];

/**
 * Funcții utilitare pentru maparea culorilor pe categorii în localStorage.
 * Deoarece noul backend DDB are atribute proprii separate, dar nu stochează codul de culoare,
 * persistăm maparea categoryId -> color pe client, completat de o generare stabilă de fallback (hash).
 */
export const getCategoryColor = (categoryId) => {
  const storedColor = localStorage.getItem(`cat_color_${categoryId}`);
  if (storedColor) return storedColor;

  // Fallback determinist stabil bazat pe ID
  let hash = 0;
  const str = String(categoryId || '');
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

export const saveCategoryColor = (categoryId, color) => {
  localStorage.setItem(`cat_color_${categoryId}`, color);
};

export const parseCategory = (backendCat) => {
  const color = getCategoryColor(backendCat.id);

  return {
    id: backendCat.id,
    name: backendCat.name,
    description: backendCat.description || '',
    color,
    recordType: backendCat.recordType,
  };
};

export const parseExpense = (backendExp) => {
  const rawDate = backendExp.expenseDate || backendExp.createdAt;
  const date = rawDate ? rawDate.split('T')[0] : new Date().toISOString().split('T')[0];

  return {
    id: backendExp.id,
    title: backendExp.name,
    amount: backendExp.amount || 0,
    date,
    categoryId: backendExp.categoryId,
    description: backendExp.description || '',
    createdAt: backendExp.createdAt,
    createdAtEpoch: backendExp.createdAtEpoch,
    expenseDate: backendExp.expenseDate,
    expenseDateEpoch: backendExp.expenseDateEpoch,
  };
};

// API calls conectate direct la noile atribute native din DDB/Pydantic
export const api = {
  // Obține toate categoriile
  async getCategories() {
    const response = await fetch(`${API_BASE_URL}/categories`);
    if (!response.ok) {
      throw new Error('Eroare la preluarea categoriilor din backend');
    }
    const data = await response.json();
    return data.map(parseCategory);
  },

  // Adaugă o categorie nouă folosind atribute native
  async createCategory(name, description, color) {
    const payload = {
      name,
      description: description || null,
    };

    const response = await fetch(`${API_BASE_URL}/categories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || 'Eroare la crearea categoriei în backend');
    }

    const data = await response.json();
    // Salvează maparea culorii pe client pentru persistența identității vizuale
    saveCategoryColor(data.id, color);
    return parseCategory(data);
  },

  // Obține toate cheltuielile
  async getExpenses() {
    const response = await fetch(`${API_BASE_URL}/expenses`);
    if (!response.ok) {
      throw new Error('Eroare la preluarea cheltuielilor din backend');
    }
    const data = await response.json();
    return data.map(parseExpense);
  },

  // Adaugă o cheltuială nouă folosind atribute native (name, amount, categoryId, description)
  async createExpense(title, amount, date, categoryId, description) {
    const expenseDate = date ? `${date}T12:00:00Z` : null;

    const payload = {
      name: title,
      categoryId: categoryId.toString(),
      description: description || null,
      amount: parseFloat(amount),
      expenseDate,
    };

    const response = await fetch(`${API_BASE_URL}/expenses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || 'Eroare la crearea cheltuielii în backend');
    }

    const data = await response.json();
    // Deoarece noul tău backend adaugă automat câmpul createdAt/createdAtEpoch,
    // data din interfață este preluată frumos din baza de date
    return parseExpense(data);
  },

  // Șterge o categorie
  async deleteCategory(id) {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || 'Eroare la ștergerea categoriei în backend');
    }
    return true;
  },

  // Șterge o cheltuială
  async deleteExpense(id) {
    const response = await fetch(`${API_BASE_URL}/expenses/${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || 'Eroare la ștergerea cheltuielii în backend');
    }
    return true;
  },

  // Exportă toate cheltuielile într-un fișier CSV salvat în bucket-ul S3 din backend
  async exportExpensesToCSV() {
    const response = await fetch(`${API_BASE_URL}/expenses/export-csv`, {
      method: 'POST',
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || 'Eroare la exportul cheltuielilor în S3');
    }

    return await response.json();
  },
};
