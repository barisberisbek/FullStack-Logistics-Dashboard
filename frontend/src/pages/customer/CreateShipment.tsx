import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  Alert,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent
} from '@mui/material';
import {
  LocalShipping,
  Category,
  Scale,
  LocationOn,
  AttachMoney,
  CheckCircle
} from '@mui/icons-material';
import { shipmentsAPI } from '../../services/api';
import { toast } from 'react-toastify';

const CreateShipment: React.FC = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [priceCalculation, setPriceCalculation] = useState<any>(null);
  const [shipmentResult, setShipmentResult] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    productName: '',
    productCategory: 'Fresh',
    weight: '',
    containerType: 'Small',
    destinationCity: '',
    destinationCountry: '',
    productImage: ''
  });

  const steps = ['Product Details', 'Destination & Container', 'Price Review', 'Confirmation'];

  const handleNext = async () => {
    if (activeStep === 2) {
      // Calculate price before final step
      await calculatePrice();
    } else if (activeStep === 3) {
      // Create shipment
      await createShipment();
      return;
    }
    setActiveStep(activeStep + 1);
  };

  const handleBack = () => {
    setActiveStep(activeStep - 1);
  };

  const calculatePrice = async () => {
    setLoading(true);
    try {
      const response = await shipmentsAPI.calculatePrice({
        weight: parseFloat(formData.weight),
        containerType: formData.containerType,
        destinationCity: formData.destinationCity,
        destinationCountry: formData.destinationCountry
      });
      setPriceCalculation(response.data);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to calculate price');
    } finally {
      setLoading(false);
    }
  };

  const createShipment = async () => {
    setLoading(true);
    try {
      const response = await shipmentsAPI.create({
        ...formData,
        weight: parseFloat(formData.weight)
      });
      
      setShipmentResult(response.data);
      
      if (response.data.alert) {
        toast.warning(response.data.alert);
      }
      
      toast.success('Shipment created successfully!');
      setActiveStep(4); // Move to confirmation
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to create shipment');
    } finally {
      setLoading(false);
    }
  };

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Name"
                value={formData.productName}
                onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocalShipping />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth required>
                <InputLabel>Product Category</InputLabel>
                <Select
                  value={formData.productCategory}
                  onChange={(e) => setFormData({ ...formData, productCategory: e.target.value })}
                  label="Product Category"
                  startAdornment={
                    <InputAdornment position="start">
                      <Category />
                    </InputAdornment>
                  }
                >
                  <MenuItem value="Fresh">Fresh Blueberries</MenuItem>
                  <MenuItem value="Frozen">Frozen Blueberries</MenuItem>
                  <MenuItem value="Organic">Organic Blueberries</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Weight (kg)"
                type="number"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Scale />
                    </InputAdornment>
                  ),
                  endAdornment: <InputAdornment position="end">kg</InputAdornment>,
                }}
                helperText="Enter the total weight of your shipment"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Image URL (optional)"
                value={formData.productImage}
                onChange={(e) => setFormData({ ...formData, productImage: e.target.value })}
                helperText="Provide a URL to an image of your product"
              />
            </Grid>
          </Grid>
        );

      case 1:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Destination City"
                value={formData.destinationCity}
                onChange={(e) => setFormData({ ...formData, destinationCity: e.target.value })}
                required
                placeholder="e.g., Berlin"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <LocationOn />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Destination Country"
                value={formData.destinationCountry}
                onChange={(e) => setFormData({ ...formData, destinationCountry: e.target.value })}
                required
                placeholder="e.g., Germany"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Container Type</InputLabel>
                <Select
                  value={formData.containerType}
                  onChange={(e) => setFormData({ ...formData, containerType: e.target.value })}
                  label="Container Type"
                >
                  <MenuItem value="Small">
                    Small Container (2,000 kg capacity) - ₺5/km
                  </MenuItem>
                  <MenuItem value="Medium">
                    Medium Container (5,000 kg capacity) - ₺8/km
                  </MenuItem>
                  <MenuItem value="Large">
                    Large Container (10,000 kg capacity) - ₺12/km
                  </MenuItem>
                </Select>
              </FormControl>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Weight: {formData.weight || 0} kg - 
                {parseFloat(formData.weight) > 10000 && ' ⚠️ Exceeds Large container capacity'}
                {parseFloat(formData.weight) > 5000 && parseFloat(formData.weight) <= 10000 && ' Requires Large container'}
                {parseFloat(formData.weight) > 2000 && parseFloat(formData.weight) <= 5000 && ' Requires Medium or Large container'}
                {parseFloat(formData.weight) <= 2000 && ' Fits in any container'}
              </Typography>
            </Grid>
          </Grid>
        );

      case 2:
        return (
          <Box>
            {priceCalculation ? (
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ mb: 3 }}>
                    Price calculated from Muğla, Turkey to {formData.destinationCity}, {formData.destinationCountry}
                  </Alert>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Shipment Details
                      </Typography>
                      <Typography variant="body2">Product: {formData.productName}</Typography>
                      <Typography variant="body2">Category: {formData.productCategory}</Typography>
                      <Typography variant="body2">Weight: {formData.weight} kg</Typography>
                      <Typography variant="body2">Container: {formData.containerType}</Typography>
                      <Typography variant="body2">
                        Destination: {formData.destinationCity}, {formData.destinationCountry}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Price Breakdown
                      </Typography>
                      <Typography variant="body2">Distance: {priceCalculation.distance} km</Typography>
                      <Typography variant="body2">Rate: ₺{priceCalculation.pricePerKm} per km</Typography>
                      <Typography variant="body2">
                        Formula: {priceCalculation.distance} km × ₺{priceCalculation.pricePerKm} 
                      </Typography>
                      <Typography variant="h5" color="primary" sx={{ mt: 2 }}>
                        Total: ₺{priceCalculation.totalPrice}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        Estimated Delivery: {priceCalculation.estimatedDeliveryDays} days
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            ) : (
              <Box sx={{ textAlign: 'center' }}>
                <Typography>Calculating price...</Typography>
              </Box>
            )}
          </Box>
        );

      case 3:
        return (
          <Box>
            <Alert severity="success" sx={{ mb: 3 }}>
              Review your shipment details and confirm to proceed
            </Alert>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Final Shipment Summary
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Product:</Typography>
                    <Typography variant="body1">{formData.productName}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Category:</Typography>
                    <Typography variant="body1">{formData.productCategory}</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Weight:</Typography>
                    <Typography variant="body1">{formData.weight} kg</Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2" color="text.secondary">Container:</Typography>
                    <Typography variant="body1">{formData.containerType}</Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="body2" color="text.secondary">Destination:</Typography>
                    <Typography variant="body1">
                      {formData.destinationCity}, {formData.destinationCountry}
                    </Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="h5" color="primary" sx={{ mt: 2 }}>
                      Total Price: ₺{priceCalculation?.totalPrice}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Box>
        );

      default:
        return (
          <Box sx={{ textAlign: 'center' }}>
            <CheckCircle sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
            <Typography variant="h5" gutterBottom>
              Shipment Created Successfully!
            </Typography>
            {shipmentResult && (
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" color="primary">
                  Order Number: {shipmentResult.shipment.orderNumber}
                </Typography>
                <Typography variant="body1" sx={{ mt: 2 }}>
                  Estimated Delivery: {new Date(shipmentResult.shipment.estimatedDelivery).toLocaleDateString()}
                </Typography>
                <Box sx={{ mt: 4 }}>
                  <Button
                    variant="contained"
                    onClick={() => navigate('/customer/my-shipments')}
                    sx={{ mr: 2 }}
                  >
                    View My Shipments
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => navigate(`/track/${shipmentResult.shipment.orderNumber}`)}
                  >
                    Track This Shipment
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
        );
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>
          Create New Shipment
        </Typography>
        
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Box sx={{ minHeight: 400 }}>
          {renderStepContent()}
        </Box>

        {activeStep < 4 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
            <Button
              disabled={activeStep === 0}
              onClick={handleBack}
            >
              Back
            </Button>
            <Button
              variant="contained"
              onClick={handleNext}
              disabled={loading}
            >
              {activeStep === 3 ? 'Create Shipment' : 'Next'}
            </Button>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default CreateShipment;
