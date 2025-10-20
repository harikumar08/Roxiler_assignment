import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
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
  Chip,
  Rating,
  Tabs,
  Tab,
  LinearProgress
} from '@mui/material';
import {
  Star as StarIcon,
  People as PeopleIcon,
  Assessment as AssessmentIcon
} from '@mui/icons-material';
import axios from '../utils/axios';

const OwnerDashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    fetchAnalytics();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('/api/owner/dashboard');
      setDashboardData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/owner/analytics');
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  const StatCard = ({ title, value, icon, color = 'primary' }) => (
    <Card>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          {icon}
          <Typography variant="h6" sx={{ ml: 1 }}>
            {title}
          </Typography>
        </Box>
        <Typography variant="h4" color={color}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  );

  const TabPanel = ({ children, value, index }) => (
    <div hidden={value !== index}>
      {value === index && children}
    </div>
  );

  const getRatingDistribution = () => {
    if (!analytics?.rating_distribution) return [];
    
    const distribution = analytics.rating_distribution;
    const total = distribution.reduce((sum, item) => sum + item.count, 0);
    
    return distribution.map(item => ({
      ...item,
      percentage: total > 0 ? (item.count / total) * 100 : 0
    }));
  };

  if (loading) {
    return (
      <Box>
        <LinearProgress />
        <Typography sx={{ mt: 2 }}>Loading dashboard...</Typography>
      </Box>
    );
  }

  if (!dashboardData) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom>
          Store Owner Dashboard
        </Typography>
        <Typography color="error">
          No store found for this account. Please contact an administrator.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Store Owner Dashboard
      </Typography>

      {/* Store Info */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h5" gutterBottom>
            {dashboardData.store.name}
          </Typography>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Average Rating"
            value={dashboardData.statistics.average_rating.toFixed(1)}
            icon={<StarIcon color="primary" />}
            color="primary"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Total Ratings"
            value={dashboardData.statistics.total_ratings}
            icon={<AssessmentIcon color="secondary" />}
            color="secondary"
          />
        </Grid>
        <Grid item xs={12} sm={4}>
          <StatCard
            title="Unique Raters"
            value={dashboardData.statistics.unique_raters}
            icon={<PeopleIcon color="success" />}
            color="success"
          />
        </Grid>
      </Grid>

      {/* Tabs */}
      <Paper sx={{ width: '100%' }}>
        <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
          <Tab label="Recent Ratings" />
          <Tab label="Rating Analytics" />
        </Tabs>

        {/* Recent Ratings Tab */}
        <TabPanel value={activeTab} index={0}>
          <Box sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Recent Ratings
            </Typography>
            {dashboardData.raters.length === 0 ? (
              <Typography color="textSecondary">
                No ratings received yet.
              </Typography>
            ) : (
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Rating</TableCell>
                      <TableCell>Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dashboardData.raters.map((rater, index) => (
                      <TableRow key={index}>
                        <TableCell>{rater.name}</TableCell>
                        <TableCell>{rater.email}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center' }}>
                            <Rating value={rater.rating} readOnly size="small" />
                            <Typography variant="body2" sx={{ ml: 1 }}>
                              ({rater.rating}/5)
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          {new Date(rater.created_at).toLocaleDateString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        </TabPanel>

        {/* Rating Analytics Tab */}
        <TabPanel value={activeTab} index={1}>
          <Box sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Rating Distribution
            </Typography>
            {analytics?.rating_distribution && analytics.rating_distribution.length > 0 ? (
              <Box>
                {getRatingDistribution().map((item) => (
                  <Box key={item.rating} sx={{ mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                      <Typography variant="body2">
                        {item.rating} Star{item.rating !== 1 ? 's' : ''}
                      </Typography>
                      <Typography variant="body2">
                        {item.count} ({item.percentage.toFixed(1)}%)
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={item.percentage}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                ))}
              </Box>
            ) : (
              <Typography color="textSecondary">
                No rating data available.
              </Typography>
            )}

            {analytics?.recent_ratings && analytics.recent_ratings.length > 0 && (
              <Box sx={{ mt: 4 }}>
                <Typography variant="h6" gutterBottom>
                  Recent Rating Activity
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>User</TableCell>
                        <TableCell>Rating</TableCell>
                        <TableCell>Date</TableCell>
                        <TableCell>Updated</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {analytics.recent_ratings.map((rating, index) => (
                        <TableRow key={index}>
                          <TableCell>{rating.user_name}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <Rating value={rating.rating} readOnly size="small" />
                              <Typography variant="body2" sx={{ ml: 1 }}>
                                ({rating.rating}/5)
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            {new Date(rating.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {rating.updated_at && rating.updated_at !== rating.created_at ? (
                              <Chip
                                label="Updated"
                                color="warning"
                                size="small"
                              />
                            ) : (
                              <Chip
                                label="New"
                                color="success"
                                size="small"
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </Box>
        </TabPanel>
      </Paper>
    </Box>
  );
};

export default OwnerDashboard;
