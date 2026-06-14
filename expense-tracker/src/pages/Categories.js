import React, { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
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
  Tooltip,
  Paper,
  InputLabel,
  MenuItem,
  FormControl,
  Select,
  Divider,
  Snackbar,
  Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import CategoryIcon from '@mui/icons-material/Category';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import { CATEGORY_COLORS } from '../constants';
import { api } from '../api';

const Categories = () => {
  const { categories, setCategories, expenses } = useOutletContext();
  const [open, setOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(CATEGORY_COLORS[0].value);
  const [errors, setErrors] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const handleClickOpen = () => {
    setOpen(true);
    setName('');
    setDescription('');
    setColor(CATEGORY_COLORS[0].value);
    setErrors({});
  };

  const handleClose = () => {
    setOpen(false);
  };

  const validate = () => {
    const tempErrors = {};
    if (!name.trim()) tempErrors.name = 'Numele categoriei este obligatoriu.';
    if (categories.some((cat) => cat.name.toLowerCase() === name.trim().toLowerCase())) {
      tempErrors.name = 'O categorie cu acest nume există deja.';
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleAddCategory = async () => {
    if (!validate()) return;

    try {
      const savedCategory = await api.createCategory(name.trim(), description.trim(), color);
      setCategories([...categories, savedCategory]);
      setOpen(false);
      setSnackbar({ open: true, message: 'Categoria a fost adăugată cu succes pe back-end (DynamoDB)!', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: `Eroare la salvare: ${err.message}`, severity: 'error' });
    }
  };

  const handleDeleteClick = (cat) => {
    // Verifică local dacă există cheltuieli în această categorie înainte de a deschide confirmarea
    const hasExpenses = expenses.some((exp) => String(exp.categoryId) === String(cat.id));
    if (hasExpenses) {
      setSnackbar({
        open: true,
        message: 'Această categorie nu poate fi ștearsă deoarece are cheltuieli asociate! Ștergeți întâi cheltuielile.',
        severity: 'error'
      });
      return;
    }

    setCategoryToDelete(cat);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;

    try {
      await api.deleteCategory(categoryToDelete.id);
      setCategories(categories.filter((cat) => cat.id !== categoryToDelete.id));
      setSnackbar({ open: true, message: 'Categoria a fost ștearsă cu succes de pe back-end!', severity: 'success' });
    } catch (err) {
      setSnackbar({ open: true, message: `Eroare la ștergere: ${err.message}`, severity: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    }
  };

  const handleDeleteDialogClose = () => {
    setDeleteDialogOpen(false);
    setCategoryToDelete(null);
  };

  // Calculează numărul de cheltuieli și suma totală pentru fiecare categorie
  const getCategoryStats = (categoryId) => {
    const catExpenses = expenses.filter((e) => e.categoryId === categoryId || e.categoryId === String(categoryId));
    const count = catExpenses.length;
    const total = catExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
    return { count, total };
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#333' }}>
            Categorii de Cheltuieli
          </Typography>
          <Typography variant="subtitle1" color="textSecondary">
            Administrează categoriile pentru a-ți organiza mai eficient bugetul
          </Typography>
        </Box>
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
          Adaugă Categorie
        </Button>
      </Box>

      {categories.length === 0 ? (
        <Paper sx={{ p: 5, textAlign: 'center', borderRadius: '12px', color: '#777' }}>
          <CategoryIcon sx={{ fontSize: 60, mb: 2, color: '#ccc' }} />
          <Typography variant="h6">Nu există nicio categorie adăugată</Typography>
          <Typography variant="body2" sx={{ mb: 3 }}>
            Creează prima ta categorie folosind butonul de mai sus.
          </Typography>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={handleClickOpen}>
            Adaugă Categorie
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {categories.map((cat) => {
            const stats = getCategoryStats(cat.id);
            return (
              <Grid item xs={12} sm={6} md={4} key={cat.id}>
                <Card
                  sx={{
                    borderRadius: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                    },
                    borderTop: `6px solid ${cat.color}`,
                    position: 'relative',
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box
                          sx={{
                            width: 14,
                            height: 14,
                            borderRadius: '50%',
                            backgroundColor: cat.color,
                          }}
                        />
                        <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                          {cat.name}
                        </Typography>
                      </Box>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleDeleteClick(cat)}
                        sx={{
                          '&:hover': { backgroundColor: '#ffebee' },
                          position: 'absolute',
                          top: 10,
                          right: 10,
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>

                    <Typography
                      variant="body2"
                      color="textSecondary"
                      sx={{
                        mb: 3,
                        minHeight: '40px',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {cat.description || 'Fără descriere disponibilă.'}
                    </Typography>

                    <Divider sx={{ mb: 2 }} />

                    <Grid container spacing={1}>
                      <Grid item xs={6}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <FormatListBulletedIcon fontSize="small" color="action" />
                          <Typography variant="caption" color="textSecondary">
                            Cheltuieli
                          </Typography>
                        </Box>
                        <Typography variant="body1" sx={{ fontWeight: 'bold', ml: 2.5 }}>
                          {stats.count} {stats.count === 1 ? 'element' : 'elemente'}
                        </Typography>
                      </Grid>
                      <Grid item xs={6}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <MonetizationOnIcon fontSize="small" color="action" />
                          <Typography variant="caption" color="textSecondary">
                            Total Cheltuit
                          </Typography>
                        </Box>
                        <Typography variant="body1" sx={{ fontWeight: 'bold', color: '#e53935', ml: 2.5 }}>
                          {stats.total.toFixed(2)} lei
                        </Typography>
                      </Grid>
                    </Grid>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Dialog pentru adăugarea unei noi categorii */}
      <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 'bold', pb: 1 }}>Creează Categorie Nouă</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <TextField
            autoFocus
            margin="dense"
            label="Nume Categorie"
            type="text"
            fullWidth
            variant="outlined"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={!!errors.name}
            helperText={errors.name}
            required
            sx={{ mb: 2, mt: 1 }}
          />

          <TextField
            margin="dense"
            label="Descriere"
            type="text"
            fullWidth
            variant="outlined"
            multiline
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            sx={{ mb: 2 }}
          />

          <FormControl fullWidth sx={{ mb: 1 }}>
            <InputLabel id="color-select-label">Culoare Categorie</InputLabel>
            <Select
              labelId="color-select-label"
              value={color}
              label="Culoare Categorie"
              onChange={(e) => setColor(e.target.value)}
              renderValue={(selectedColor) => {
                const selected = CATEGORY_COLORS.find((c) => c.value === selectedColor);
                return (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 16, height: 16, borderRadius: '50%', backgroundColor: selectedColor }} />
                    <Typography>{selected ? selected.name : 'Selectează'}</Typography>
                  </Box>
                );
              }}
            >
              {CATEGORY_COLORS.map((c) => (
                <MenuItem key={c.value} value={c.value}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, width: '100%' }}>
                    <Box sx={{ width: 20, height: 20, borderRadius: '50%', backgroundColor: c.value }} />
                    <Typography>{c.name}</Typography>
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {/* Previzualizare rapidă culoare */}
          <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: 'center' }}>
            {CATEGORY_COLORS.map((c) => (
              <Tooltip title={c.name} key={c.value}>
                <IconButton
                  onClick={() => setColor(c.value)}
                  sx={{
                    width: 32,
                    height: 32,
                    backgroundColor: c.value,
                    border: color === c.value ? '3px solid #333' : '2px solid transparent',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                    '&:hover': {
                      backgroundColor: c.value,
                      opacity: 0.8,
                    },
                  }}
                />
              </Tooltip>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1 }}>
          <Button onClick={handleClose} color="inherit" sx={{ textTransform: 'none', fontWeight: 'bold' }}>
            Anulează
          </Button>
          <Button
            onClick={handleAddCategory}
            variant="contained"
            sx={{
              textTransform: 'none',
              fontWeight: 'bold',
              borderRadius: '8px',
              px: 3,
            }}
          >
            Salvează Categoria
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

      {/* Dialog Personalizat Material UI pentru Confirmarea Ștergerii Categoriei */}
      <Dialog
        open={deleteDialogOpen}
        onClose={handleDeleteDialogClose}
        PaperProps={{ sx: { borderRadius: '12px', p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 'bold' }}>Confirmare Ștergere</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Sigur doriți să ștergeți categoria{' '}
            <strong style={{ color: categoryToDelete?.color }}>
              {categoryToDelete?.name}
            </strong>
            ? Această acțiune este ireversibilă și va fi ștearsă din baza de date persistentă.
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
            Șterge Categoria
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Categories;
