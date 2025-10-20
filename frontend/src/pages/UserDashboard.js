import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Rating
} from '@mui/material';
import {
  Search as SearchIcon,
  Star as StarIcon
} from '@mui/icons-material';
import axios from '../utils/axios';

const UserDashboard = () => {
  const [stores, setStores] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [searchFilters, setSearchFilters] = useState({
    name: '',
    address: ''
  });
  const [ratingDialog, setRatingDialog] = useState({
    open: false,
    store: null,
    rating: 0
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStores();
    fetchUserRatings();
  }, []);

  const fetchStores = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchFilters.name) params.append('name', searchFilters.name);
      if (searchFilters.address) params.append('address', searchFilters.address);
      
      const response = await axios.get(`/api/user/stores?${params}`);
      setStores(response.data);
    } catch (error) {
      console.error('Error fetching stores:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserRatings = async () => {
    try {
      const response = await axios.get('/api/user/ratings');
      setRatings(response.data);
    } catch (error) {
      console.error('Error fetching ratings:', error);
    }
  };

  const handleSearch = () => {
    fetchStores();
  };

  const handleRatingSubmit = async () => {
    try {
      if (ratingDialog.store) {
        await axios.post('/api/user/ratings', {
          store_id: ratingDialog.store.id,
          rating: ratingDialog.rating
        });
        
        setRatingDialog({ open: false, store: null, rating: 0 });
        fetchStores();
        fetchUserRatings();
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
    }
  };

  const openRatingDialog = (store) => {
    const existingRating = ratings.find(r => r.store_id === store.id);
    setRatingDialog({
      open: true,
      store,
      rating: existingRating ? existingRating.rating : 0
    });
  };

  const getStoreCard = (store) => (
    <Card key={store.id} sx={{ mb: 2 }}>
      <CardContent>
        <Grid container spacing={2}>
          <Grid item xs={12} md={8}>
            <Typography variant="h6" gutterBottom>
              {store.name}
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              {store.address || 'No address provided'}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
              <Rating
                value={store.overall_rating || 0}
                readOnly
                precision={0.1}
                size="small"
              />
              <Typography variant="body2" sx={{ ml: 1 }}>
                ({store.total_ratings || 0} ratings)
              </Typography>
            </Box>
            {store.user_rating && (
              <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <Typography variant="body2" sx={{ mr: 1 }}>
                  Your rating:
                </Typography>
                <Rating
                  value={store.user_rating}
                  readOnly
                  size="small"
                />
              </Box>
            )}
          </Grid>
          <Grid item xs={12} md={4} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              onClick={() => openRatingDialog(store)}
              startIcon={<StarIcon />}
            >
              {store.user_rating ? 'Update Rating' : 'Rate Store'}
            </Button>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Store Ratings
      </Typography>

      {/* Search Section */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Search Stores
        </Typography>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              label="Search by name"
              value={searchFilters.name}
              onChange={(e) => setSearchFilters({ ...searchFilters, name: e.target.value })}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <TextField
              fullWidth
              label="Search by address"
              value={searchFilters.address}
              onChange={(e) => setSearchFilters({ ...searchFilters, address: e.target.value })}
              size="small"
            />
          </Grid>
          <Grid item xs={12} sm={4}>
            <Button
              variant="contained"
              onClick={handleSearch}
              startIcon={<SearchIcon />}
              fullWidth
            >
              Search
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Stores List */}
      <Typography variant="h6" gutterBottom>
        Available Stores
      </Typography>
      {loading ? (
        <Typography>Loading stores...</Typography>
      ) : stores.length === 0 ? (
        <Typography>No stores found matching your criteria.</Typography>
      ) : (
        <Box>
          {stores.map(store => getStoreCard(store))}
        </Box>
      )}

      {/* My Ratings Section */}
      {ratings.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h6" gutterBottom>
            My Ratings
          </Typography>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Store Name</TableCell>
                  <TableCell>Address</TableCell>
                  <TableCell>My Rating</TableCell>
                  <TableCell>Date</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ratings.map((rating) => (
                  <TableRow key={rating.id}>
                    <TableCell>{rating.store_name}</TableCell>
                    <TableCell>{rating.store_address || 'N/A'}</TableCell>
                    <TableCell>
                      <Rating value={rating.rating} readOnly size="small" />
                    </TableCell>
                    <TableCell>
                      {new Date(rating.updated_at || rating.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        onClick={() => openRatingDialog({
                          id: rating.store_id,
                          name: rating.store_name,
                          address: rating.store_address
                        })}
                      >
                        Update
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      )}

      {/* Rating Dialog */}
      <Dialog open={ratingDialog.open} onClose={() => setRatingDialog({ open: false, store: null, rating: 0 })}>
        <DialogTitle>
          {ratingDialog.store ? `Rate ${ratingDialog.store.name}` : 'Rate Store'}
        </DialogTitle>
        <DialogContent>
          {ratingDialog.store && (
            <Box>
              <Typography variant="body1" gutterBottom>
                {ratingDialog.store.address || 'No address provided'}
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>
                  Your Rating:
                </Typography>
                <Rating
                  value={ratingDialog.rating}
                  onChange={(event, newValue) => {
                    setRatingDialog({ ...ratingDialog, rating: newValue });
                  }}
                  size="large"
                />
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRatingDialog({ open: false, store: null, rating: 0 })}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleRatingSubmit}
            disabled={ratingDialog.rating === 0}
          >
            {ratingDialog.store && ratings.find(r => r.store_id === ratingDialog.store.id) ? 'Update Rating' : 'Submit Rating'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UserDashboard;
