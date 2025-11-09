import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardMedia,
  AppBar,
  Toolbar,
  Paper
} from '@mui/material';
import {
  LocalShipping,
  Assessment,
  Inventory,
  DirectionsBoat,
  LocationOn,
  Speed
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const features = [
    {
      icon: <LocalShipping fontSize="large" />,
      title: 'Global Shipping',
      description: 'Ship your goods from Muğla to destinations worldwide with our efficient logistics network.'
    },
    {
      icon: <DirectionsBoat fontSize="large" />,
      title: 'Fleet Management',
      description: '3 Ships and 4 Trucks ready to transport your cargo safely and on time.'
    },
    {
      icon: <Assessment fontSize="large" />,
      title: 'Real-time Tracking',
      description: 'Track your shipments in real-time and get instant updates on delivery status.'
    },
    {
      icon: <Inventory fontSize="large" />,
      title: 'Smart Container Optimization',
      description: 'Advanced bin packing algorithm ensures maximum container utilization and cost efficiency.'
    },
    {
      icon: <LocationOn fontSize="large" />,
      title: 'From Muğla to the World',
      description: 'Headquarters in Muğla, Turkey - connecting local producers with global markets.'
    },
    {
      icon: <Speed fontSize="large" />,
      title: 'Instant Price Calculation',
      description: 'Get immediate quotes based on distance and container type for transparent pricing.'
    }
  ];

  return (
    <>
      <AppBar position="static" sx={{ background: 'transparent', boxShadow: 'none' }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
            🚢 Transport Management System
          </Typography>
          {user ? (
            <Button 
              color="inherit" 
              onClick={() => navigate(user.role === 'Admin' ? '/admin' : '/customer')}
              variant="outlined"
            >
              Dashboard
            </Button>
          ) : (
            <>
              <Button color="inherit" onClick={() => navigate('/login')}>
                Login
              </Button>
              <Button 
                color="inherit" 
                onClick={() => navigate('/register')}
                variant="outlined"
                sx={{ ml: 2 }}
              >
                Register
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>

      {/* Hero Section */}
      <Box className="hero-section">
        <Container>
          <Typography variant="h1" className="hero-title" gutterBottom>
            Global Freight Transport & Management
          </Typography>
          <Typography variant="h5" className="hero-subtitle" paragraph>
            📍 Head Office: Muğla, Turkey | Shipping Worldwide
          </Typography>
          <Box sx={{ mt: 4 }}>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate(user ? '/customer/create-shipment' : '/register')}
              sx={{ 
                mr: 2, 
                px: 4, 
                py: 1.5,
                fontSize: '1.1rem',
                backgroundColor: 'white',
                color: 'primary.main',
                '&:hover': {
                  backgroundColor: '#f5f5f5'
                }
              }}
            >
              Create Shipment
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate('/track')}
              sx={{ 
                px: 4, 
                py: 1.5,
                fontSize: '1.1rem',
                borderColor: 'white',
                color: 'white',
                '&:hover': {
                  borderColor: 'white',
                  backgroundColor: 'rgba(255,255,255,0.1)'
                }
              }}
            >
              Track Order
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Features Section */}
      <Container sx={{ py: 8 }}>
        <Typography variant="h3" align="center" gutterBottom sx={{ mb: 6 }}>
          Why Choose Our Services?
        </Typography>
        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} md={4} key={index}>
              <Card 
                className="dashboard-card"
                sx={{ 
                  height: '100%',
                  textAlign: 'center',
                  p: 3,
                  backgroundColor: 'rgba(255,255,255,0.95)'
                }}
              >
                <Box sx={{ color: 'primary.main', mb: 2 }}>
                  {feature.icon}
                </Box>
                <Typography variant="h6" gutterBottom>
                  {feature.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {feature.description}
                </Typography>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Pricing Section */}
      <Box sx={{ backgroundColor: '#f5f5f5', py: 8 }}>
        <Container>
          <Typography variant="h3" align="center" gutterBottom sx={{ mb: 6 }}>
            Container Types & Pricing
          </Typography>
          <Grid container spacing={4} justifyContent="center">
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="h5" color="primary" gutterBottom>
                  Small Container
                </Typography>
                <Typography variant="h3" gutterBottom>
                  ₺5
                </Typography>
                <Typography variant="subtitle1" color="text.secondary">
                  per kilometer
                </Typography>
                <Typography variant="body1" sx={{ mt: 2 }}>
                  Capacity: 2,000 kg
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, textAlign: 'center', border: '2px solid', borderColor: 'primary.main' }}>
                <Typography variant="h5" color="primary" gutterBottom>
                  Medium Container
                </Typography>
                <Typography variant="h3" gutterBottom>
                  ₺8
                </Typography>
                <Typography variant="subtitle1" color="text.secondary">
                  per kilometer
                </Typography>
                <Typography variant="body1" sx={{ mt: 2 }}>
                  Capacity: 5,000 kg
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 3, textAlign: 'center' }}>
                <Typography variant="h5" color="primary" gutterBottom>
                  Large Container
                </Typography>
                <Typography variant="h3" gutterBottom>
                  ₺12
                </Typography>
                <Typography variant="subtitle1" color="text.secondary">
                  per kilometer
                </Typography>
                <Typography variant="body1" sx={{ mt: 2 }}>
                  Capacity: 10,000 kg
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ backgroundColor: '#333', color: 'white', py: 4, mt: 8 }}>
        <Container>
          <Grid container spacing={4}>
            <Grid item xs={12} md={4}>
              <Typography variant="h6" gutterBottom>
                Transport Management System
              </Typography>
              <Typography variant="body2">
                Connecting Muğla to the world with reliable and efficient shipping services.
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="h6" gutterBottom>
                Our Fleet
              </Typography>
              <Typography variant="body2">
                • BlueSea (100,000 kg capacity)<br />
                • OceanStar (120,000 kg capacity)<br />
                • AegeanWind (90,000 kg capacity)<br />
                • 4 Modern Trucks for local delivery
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="h6" gutterBottom>
                Contact
              </Typography>
              <Typography variant="body2">
                📍 Head Office: Muğla, Turkey<br />
                📧 info@transport-mugla.com<br />
                📞 +90 252 XXX XX XX
              </Typography>
            </Grid>
          </Grid>
          <Typography variant="body2" align="center" sx={{ mt: 4, pt: 2, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            © 2024 Transport Management System. All rights reserved.
          </Typography>
        </Container>
      </Box>
    </>
  );
};

export default HomePage;
