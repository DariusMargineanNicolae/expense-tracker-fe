import React, { useState, useMemo } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Box,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  Chip,
  Tooltip,
  Snackbar,
  Alert,
  CircularProgress,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import AssessmentIcon from '@mui/icons-material/Assessment';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import ReceiptIcon from '@mui/icons-material/Receipt';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { api } from '../api';

const Expenses = () => {
  const { expenses, setExpenses, categories } = useOutletContext();

  // State-uri pentru listă, filtrare și paginare
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // State-uri pentru dialogul de adăugare
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // State-uri pentru dialogul de ștergere personalizat
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleClickOpen = () => {
    setOpen(true);
    setTitle('');
    setAmount('');
    setDate(new Date().toISOString().split('T')[0]);
    // Pre-selectează prima categorie dacă există
    setCategoryId(categories.length > 0 ? categories[0].id : '');
    setDescription('');
    setErrors({});
  };

  const handleClose = () => {
    setOpen(false);
  };

  const validate = () => {
    const tempErrors = {};
    if (!title.trim()) tempErrors.title = 'Titlul cheltuielii este obligatoriu.';
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      tempErrors.amount = 'Introduceți o sumă validă mai mare decât 0.';
    }
    if (!date) tempErrors.date = 'Data este obligatorie.';
    if (!categoryId) tempErrors.categoryId = 'Selectați o categorie.';
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleAddExpense = async () => {
    if (!validate()) return;

    try {
      const savedExpense = await api.createExpense(
        title.trim(),
        parseFloat(amount),
        date,
        categoryId,
        description.trim()
      );
      setExpenses([savedExpense, ...expenses]);
      setOpen(false);
      setSnackbar({ open: true, message: 'Cheltuiala a fost adăugată cu succes pe back-end (DynamoDB)!', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: `Eroare la salvare: ${err.message}`, severity: 'error' });
    }
  };

  const handleDeleteClick = (exp) => {
    setExpenseToDelete(exp);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;

    try {
      await api.deleteExpense(expenseToDelete.id);
      setExpenses(expenses.filter((exp) => exp.id !== expenseToDelete.id));
      setSnackbar({ open: true, message: 'Cheltuiala a fost ștearsă cu succes de pe back-end (DynamoDB)!', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: `Eroare la ștergere: ${err.message}`, severity: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setExpenseToDelete(null);
    }
  };

  const handleDeleteDialogClose = () => {
    setDeleteDialogOpen(false);
    setExpenseToDelete(null);
  };

  const handleExportCSV = async () => {
    if (expenses.length === 0) {
      setSnackbar({
        open: true,
        message: 'Nu există nicio cheltuială de exportat!',
        severity: 'warning'
      });
      return;
    }

    setIsExporting(true);
    try {
      // 1. Apelează endpoint-ul de backend pentru a salva în S3
      const result = await api.exportExpensesToCSV();

      // 2. Creează și descarcă local fișierul CSV în browser pentru utilizator
      const csvRows = [];
      // Header-ul identic cu cel din backend
      csvRows.push(["Nume", "numele categoriei", "Suma", "expenseDate-ul", "descriere"].join(","));
      
      for (const exp of expenses) {
        const category = categoryMap[String(exp.categoryId)];
        const categoryName = category ? category.name : "Categorie Necunoscută";
        const row = [
          exp.title,
          categoryName,
          exp.amount,
          exp.date,
          exp.description || ''
        ];
        // Escaparea caracterelor speciale din CSV (ghilimele etc.)
        const escapedRow = row.map(val => {
          const strVal = String(val ?? '');
          return `"${strVal.replace(/"/g, '""')}"`;
        });
        csvRows.push(escapedRow.join(","));
      }

      const blob = new Blob(["\ufeff", csvRows.join("\n")], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", result.filename || `export_cheltuieli_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setSnackbar({
        open: true,
        message: `Export realizat cu succes! Fișierul a fost salvat în cloud S3 și descărcat local.`,
        severity: 'success'
      });
    } catch (err) {
      console.error(err);
      setSnackbar({
        open: true,
        message: `Eroare la exportul CSV: ${err.message}`,
        severity: 'error'
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Mapare ID categorie -> Obiect categorie
  const categoryMap = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      map[String(cat.id)] = cat;
    });
    return map;
  }, [categories]);

  // Filtrare și Sortare Cheltuieli
  const filteredAndSortedExpenses = useMemo(() => {
    return expenses
      .filter((exp) => {
        const matchesSearch =
          exp.title.toLowerCase().includes(search.toLowerCase()) ||
          (exp.description && exp.description.toLowerCase().includes(search.toLowerCase()));
        
        const matchesCategory = filterCategory === 'all' || String(exp.categoryId) === String(filterCategory);

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return new Date(b.date) - new Date(a.date);
        if (sortBy === 'date-asc') return new Date(a.date) - new Date(b.date);
        if (sortBy === 'amount-desc') return b.amount - a.amount;
        if (sortBy === 'amount-asc') return a.amount - b.amount;
        return 0;
      });
  }, [expenses, search, filterCategory, sortBy]);

  // Calcule pentru Dashboard statistici (pentru datele filtrate sau totale)
  const stats = useMemo(() => {
    const total = expenses.reduce((sum, e) => sum + e.amount, 0);
    const count = expenses.length;
    
    let highest = { title: 'N/A', amount: 0 };
    if (count > 0) {
      const maxExp = expenses.reduce((max, e) => (e.amount > max.amount ? e : max), expenses[0]);
      highest = { title: maxExp.title, amount: maxExp.amount };
    }

    // Cea mai consumatoare categorie
    const catSums = {};
    expenses.forEach((e) => {
      const catKey = String(e.categoryId);
      catSums[catKey] = (catSums[catKey] || 0) + e.amount;
    });

    let topCategoryName = 'N/A';
    let topCategorySum = 0;
    let topCategoryColor = '#9e9e9e';

    Object.keys(catSums).forEach((catId) => {
      if (catSums[catId] > topCategorySum) {
        topCategorySum = catSums[catId];
        const cat = categoryMap[String(catId)];
        topCategoryName = cat ? cat.name : 'Necunoscută';
        topCategoryColor = cat ? cat.color : '#9e9e9e';
      }
    });

    return { total, count, highest, topCategory: { name: topCategoryName, sum: topCategorySum, color: topCategoryColor } };
  }, [expenses, categoryMap]);

  // Schimbare pagină
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Afișează bucățile paginate de cheltuieli
  const paginatedExpenses = useMemo(() => {
    return filteredAndSortedExpenses.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
  }, [filteredAndSortedExpenses, page, rowsPerPage]);

  return (
    <Box>
      {/* Zona de antet */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#333' }}>
            Cheltuieli înregistrate
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            Monitorizează unde merg banii tăi și păstrează finanțele sub control
          </Typography>
        </Box>
        {categories.length === 0 ? (
          <Tooltip title="Trebuie să adaugi o categorie mai întâi">
            <Button
              component={Link}
              to="/categorii"
              variant="contained"
              color="warning"
              startIcon={<AddIcon />}
              sx={{ borderRadius: '8px', textTransform: 'none', px: 3, py: 1, fontWeight: 'bold' }}
            >
              Creează Categorie Nouă
            </Button>
          </Tooltip>
        ) : (
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              color="primary"
              startIcon={isExporting ? <CircularProgress size={18} color="inherit" /> : <FileDownloadIcon />}
              onClick={handleExportCSV}
              disabled={isExporting}
              sx={{
                borderRadius: '8px',
                textTransform: 'none',
                px: 3,
                py: 1,
                fontWeight: 'bold',
                borderWidth: '1.5px',
                '&:hover': {
                  borderWidth: '1.5px',
                }
              }}
            >
              {isExporting ? 'Se exportă...' : 'Exportă CSV'}
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleClickOpen}
              sx={{
                borderRadius: '8px',
                textTransform: 'none',
                px: 3,
                py: 1,
                fontWeight: 'bold',
                boxShadow: '0 4px 10px rgba(25, 118, 210, 0.3)',
              }}
            >
              Adaugă Cheltuială
            </Button>
          </Box>
        )}
      </Box>

      {/* Secțiunea Statistici Dashboard */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Total Cheltuieli */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', backgroundColor: '#1976d2', color: 'white' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ backgroundColor: 'rgba(255,255,255,0.2)', p: 1.5, borderRadius: '8px', display: 'flex' }}>
                <AccountBalanceWalletIcon sx={{ fontSize: 32 }} />
              </Box>
              <Box>
                <Typography variant="caption" sx={{ opacity: 0.8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Total Cheltuit
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                  {stats.total.toFixed(2)} lei
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Număr Tranzacții */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ backgroundColor: '#e3f2fd', color: '#1976d2', p: 1.5, borderRadius: '8px', display: 'flex' }}>
                <ReceiptIcon sx={{ fontSize: 32 }} />
              </Box>
              <Box>
                <Typography variant="caption" color="textSecondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Nr. Tranzacții
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#333' }}>
                  {stats.count} {stats.count === 1 ? 'cheltuială' : 'cheltuieli'}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Cea mai mare cheltuială */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ backgroundColor: '#ffebee', color: '#e53935', p: 1.5, borderRadius: '8px', display: 'flex' }}>
                <TrendingUpIcon sx={{ fontSize: 32 }} />
              </Box>
              <Box sx={{ overflow: 'hidden' }}>
                <Typography variant="caption" color="textSecondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Cea mai mare plată
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#d32f2f' }}>
                  {stats.highest.amount.toFixed(2)} lei
                </Typography>
                <Typography variant="caption" color="textSecondary" noWrap component="div" sx={{ fontWeight: 'medium' }}>
                  {stats.highest.title}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Top Categorie Consumatoare */}
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Box sx={{ backgroundColor: '#f3e5f5', color: '#8e24aa', p: 1.5, borderRadius: '8px', display: 'flex' }}>
                <AssessmentIcon sx={{ fontSize: 32 }} />
              </Box>
              <Box sx={{ overflow: 'hidden' }}>
                <Typography variant="caption" color="textSecondary" sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Top Categorie Consum
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 'bold', color: stats.topCategory.color }}>
                  {stats.topCategory.sum.toFixed(2)} lei
                </Typography>
                <Typography variant="caption" color="textSecondary" noWrap component="div" sx={{ fontWeight: 'medium' }}>
                  {stats.topCategory.name}
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Sistem de Filtrare și Căutare */}
      <Paper sx={{ p: 2, mb: 3, borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        <Grid container spacing={2} alignItems="center">
          {/* Casetă Căutare */}
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="Caută în titlu sau descriere..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          {/* Filtru Categorie */}
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel id="filter-category-label">Categorie</InputLabel>
              <Select
                labelId="filter-category-label"
                value={filterCategory}
                label="Categorie"
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="all">Toate categoriile</MenuItem>
                {categories.map((cat) => (
                  <MenuItem key={cat.id} value={cat.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: cat.color }} />
                      {cat.name}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Sortare */}
          <Grid item xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel id="sort-by-label">Sortează după</InputLabel>
              <Select
                labelId="sort-by-label"
                value={sortBy}
                label="Sortează după"
                onChange={(e) => setSortBy(e.target.value)}
              >
                <MenuItem value="date-desc">Dată (Cea mai recentă)</MenuItem>
                <MenuItem value="date-asc">Dată (Cea mai veche)</MenuItem>
                <MenuItem value="amount-desc">Suma (Mare → Mică)</MenuItem>
                <MenuItem value="amount-asc">Suma (Mică → Mare)</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          {/* Reset Filters sau indicator */}
          <Grid item xs={12} md={2} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: '#666' }}>
              <FilterListIcon fontSize="small" />
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                Filtrate: {filteredAndSortedExpenses.length} / {expenses.length}
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Tabelul de Cheltuieli */}
      {filteredAndSortedExpenses.length === 0 ? (
        <Paper sx={{ p: 5, textAlign: 'center', borderRadius: '12px', color: '#777' }}>
          <ReceiptIcon sx={{ fontSize: 60, mb: 2, color: '#ccc' }} />
          <Typography variant="h6">Nu s-a găsit nicio cheltuială</Typography>
          <Typography variant="body2">
            Modifică filtrele de mai sus sau adaugă o cheltuială nouă în sistem.
          </Typography>
        </Paper>
      ) : (
        <TableContainer component={Paper} sx={{ borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead sx={{ backgroundColor: '#f8fafc' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Titlu & Detalii</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Categorie</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Dată</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="right">Sumă</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }} align="center">Acțiuni</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedExpenses.map((exp) => {
                const category = categoryMap[String(exp.categoryId)];
                return (
                  <TableRow key={exp.id} sx={{ '&:last-child td, &:last-child th': { border: 0 }, '&:hover': { backgroundColor: '#fdfdfd' } }}>
                    <TableCell>
                      <Typography sx={{ fontWeight: 'bold', color: '#333' }}>{exp.title}</Typography>
                      {exp.description && (
                        <Typography variant="caption" color="textSecondary" sx={{ display: 'block', maxWidth: '300px' }}>
                          {exp.description}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {category ? (
                        <Chip
                          label={category.name}
                          size="small"
                          sx={{
                            backgroundColor: category.color + '15', // 15 pentru 8% opacitate HEX
                            color: category.color,
                            borderColor: category.color,
                            border: '1px solid',
                            fontWeight: 'bold',
                          }}
                        />
                      ) : (
                        <Chip label="Fără Categorie" size="small" variant="outlined" />
                      )}
                    </TableCell>
                    <TableCell>{new Date(exp.date).toLocaleDateString('ro-RO')}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 'bold', color: '#e53935', fontSize: '1.05rem' }}>
                      -{exp.amount.toFixed(2)} lei
                    </TableCell>
                    <TableCell align="center">
                      <IconButton size="small" color="error" onClick={() => handleDeleteClick(exp)} sx={{ '&:hover': { backgroundColor: '#ffebee' } }}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredAndSortedExpenses.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Linii pe pagină:"
            labelDisplayedRows={({ from, to, count }) => `${from}-${to} din ${count !== -1 ? count : `mai mult de ${to}`}`}
          />
        </TableContainer>
      )}

      {/* Dialog pentru adăugarea unei noi cheltuieli */}
      <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', pb: 1 }}>Adaugă Cheltuială Nouă</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TextField
            autoFocus
            margin="dense"
            label="Titlu Cheltuială"
            type="text"
            fullWidth
            variant="outlined"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={!!errors.title}
            helperText={errors.title}
            required
            sx={{ mb: 2, mt: 1 }}
          />

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={6}>
              <TextField
                label="Suma (lei)"
                type="number"
                fullWidth
                variant="outlined"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                error={!!errors.amount}
                helperText={errors.amount}
                required
                InputProps={{
                  startAdornment: <InputAdornment position="start">lei</InputAdornment>,
                }}
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                label="Data"
                type="date"
                fullWidth
                variant="outlined"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                error={!!errors.date}
                helperText={errors.date}
                required
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Grid>
          </Grid>

          <FormControl fullWidth sx={{ mb: 2 }} error={!!errors.categoryId}>
            <InputLabel id="expense-category-label">Categorie</InputLabel>
            <Select
              labelId="expense-category-label"
              value={categoryId}
              label="Categorie"
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              {categories.map((cat) => (
                <MenuItem key={cat.id} value={cat.id}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: cat.color }} />
                    <Typography>{cat.name}</Typography>
                  </Box>
                </MenuItem>
              ))}
            </Select>
            {errors.categoryId && <Typography variant="caption" color="error" sx={{ ml: 1.5, mt: 0.5 }}>{errors.categoryId}</Typography>}
          </FormControl>

          <TextField
            margin="dense"
            label="Descriere / Note"
            type="text"
            fullWidth
            variant="outlined"
            multiline
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={handleClose} color="inherit" sx={{ textTransform: 'none', fontWeight: 'bold' }}>
            Anulează
          </Button>
          <Button
            onClick={handleAddExpense}
            variant="contained"
            sx={{
              textTransform: 'none',
              fontWeight: 'bold',
              borderRadius: '8px',
              px: 3,
            }}
          >
            Salvează Cheltuiala
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Personalizat Material UI pentru Confirmarea Ștergerii Cheltuielii */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteDialogClose}
        PaperProps={{ sx: { borderRadius: '12px', p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 'bold' }}>Confirmare Ștergere Cheltuială</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Sigur doriți să ștergeți cheltuiala <strong>{expenseToDelete?.title}</strong> în valoare de{' '}
            <strong style={{ color: '#e53935' }}>{expenseToDelete?.amount.toFixed(2)} lei</strong>?
            Această acțiune este ireversibilă și va fi ștearsă din baza de date persistentă.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleDeleteDialogClose}
            color="inherit"
            sx={{ textTransform: 'none', fontWeight: 'bold' }}
          >
            Anulează
          </Button>
          <Button
            onClick={handleConfirmDelete}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
              fontWeight: 'bold',
              borderRadius: '8px',
              px: 2,
            }}
          >
            Șterge Cheltuiala
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Expenses;
