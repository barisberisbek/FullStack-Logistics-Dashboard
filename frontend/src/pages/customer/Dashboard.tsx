import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  CardActions,
  Button,
  AppBar,
  Toolbar,
  IconButton,
  Avatar,
  Menu,
  MenuItem
} from '@mui/material';
import {
  LocalShipping,
  AddBox,
  History,
  TrackChanges,
  Logout,
  Person,
  DirectionsBoat,
  Assessment
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { shipmentsAPI } from '../../services/api';
import { Shipment } from '../../types';
import { toast } from 'react-toastify';

const CustomerDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [recentShipments, setRecentShipments] = useState<Shipment[]>([]);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [stats, setStats] = useState({
    totalShipments: 0,
    pendingShipments: 0,
    inTransitShipments: 0,
    deliveredShipments: 0
  });

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
    try {
      const response = await shipmentsAPI.getMyShipments();
      const shipments = response.data;
      setRecentShipments(shipments.slice(0, 5)); // Show only 5 recent shipments
      
      // Calculate stats
      setStats({
        totalShipments: shipments.length,
        pendingShipments: shipments.filter(s => s.status === 'Pending').length,
        inTransitShipments: shipments.filter(s => s.status === 'In Transit').length,
        deliveredShipments: shipments.filter(s => s.status === 'Delivered').length
      });
    } catch (error) {
      toast.error('Failed to fetch shipments');
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return '#ffd93d';
      case 'Ready': return '#6bbf59';
      case 'In Transit': return '#4a90e2';
      case 'Delivered': return '#50c878';
      default: return '#gray';
    }
  };

  const menuItems = [
    { title: 'Create Shipment', icon: <AddBox />, path: '/customer/create-shipment', color: '#4caf50' },
    { title: 'My Shipments', icon: <History />, path: '/customer/my-shipments', color: '#2196f3' },
    { title: 'Track Shipment', icon: <TrackChanges />, path: '/track', color: '#ff9800' }
  ];

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <DirectionsBoat sx={{ mr: 2 }} />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Transport Management System - Customer Portal
          </Typography>
          <Typography sx={{ mr: 2 }}>
            Welcome, {user?.fullName}!
          </Typography>
          <IconButton onClick={handleMenuOpen} color="inherit">
            <Avatar sx={{ bgcolor: 'secondary.main' }}>
              {user?.fullName?.charAt(0).toUpperCase()}
            </Avatar>
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
          >
            <MenuItem onClick={() => { handleMenuClose(); navigate('/'); }}>
              <Person sx={{ mr: 1 }} /> Profile
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <Logout sx={{ mr: 1 }} /> Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          Customer Dashboard
        </Typography>
        
        {/* Statistics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <LocalShipping color="primary" sx={{ fontSize: 40 }} />
              <Typography variant="h4" sx={{ mt: 1 }}>
                {stats.totalShipments}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Shipments
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Assessment sx={{ fontSize: 40, color: '#ffd93d' }} />
              <Typography variant="h4" sx={{ mt: 1 }}>
                {stats.pendingShipments}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Pending
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <LocalShipping sx={{ fontSize: 40, color: '#4a90e2' }} />
              <Typography variant="h4" sx={{ mt: 1 }}>
                {stats.inTransitShipments}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                In Transit
              </Typography>
            </Paper>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <LocalShipping sx={{ fontSize: 40, color: '#50c878' }} />
              <Typography variant="h4" sx={{ mt: 1 }}>
                {stats.deliveredShipments}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Delivered
              </Typography>
            </Paper>
          </Grid>
        </Grid>

        {/* Quick Actions */}
        <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
          Quick Actions
        </Typography>
        <Grid container spacing={3} sx={{ mb: 4 }}>
          {menuItems.map((item, index) => (
            <Grid item xs={12} md={4} key={index}>
              <Card className="dashboard-card">
                <CardContent sx={{ textAlign: 'center' }}>
                  <Box sx={{ color: item.color, mb: 2 }}>
                    {React.cloneElement(item.icon, { sx: { fontSize: 48 } })}
                  </Box>
                  <Typography variant="h6">
                    {item.title}
                  </Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: 'center' }}>
                  <Button 
                    variant="contained" 
                    onClick={() => navigate(item.path)}
                    sx={{ backgroundColor: item.color }}
                  >
                    Go to {item.title}
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Recent Shipments */}
        <Typography variant="h5" gutterBottom sx={{ mt: 4 }}>
          Recent Shipments
        </Typography>
        <Paper sx={{ p: 2 }}>
          {recentShipments.length > 0 ? (
            <Box>
              {recentShipments.map((shipment) => (
                <Box
                  key={shipment.orderNumber}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    p: 2,
                    borderBottom: '1px solid #e0e0e0',
                    '&:last-child': { borderBottom: 'none' }
                  }}
                >
                  <Box>
                    <Typography variant="subtitle1">
                      Order #{shipment.orderNumber}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {shipment.destination} • {shipment.weight}kg
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                      ₺{shipment.price}
                    </Typography>
                    <Box
                      sx={{
                        px: 2,
                        py: 0.5,
                        borderRadius: 2,
                        backgroundColor: getStatusColor(shipment.status),
                        color: 'white'
                      }}
                    >
                      {shipment.status}
                    </Box>
                  </Box>
                </Box>
              ))}
              <Box sx={{ textAlign: 'center', mt: 2 }}>
                <Button onClick={() => navigate('/customer/my-shipments')}>
                  View All Shipments
                </Button>
              </Box>
            </Box>
          ) : (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body1" color="text.secondary">
                No shipments yet
              </Typography>
              <Button
                variant="contained"
                sx={{ mt: 2 }}
                onClick={() => navigate('/customer/create-shipment')}
              >
                Create Your First Shipment
              </Button>
            </Box>
          )}
        </Paper>
      </Container>
    </>
  );
};

export default CustomerDashboard;
