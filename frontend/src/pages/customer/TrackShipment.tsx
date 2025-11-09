import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Paper, TextField, Button, Typography, Box, Alert } from '@mui/material';
import { shipmentsAPI } from '../../services/api';

const TrackShipment: React.FC = () => {
  const { orderId } = useParams();
  const [trackingId, setTrackingId] = useState(orderId || '');
  const [shipment, setShipment] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrack = async () => {
    if (!trackingId) return;
    setLoading(true);
    setError('');
    try {
      const response = await shipmentsAPI.track(trackingId);
      setShipment(response.data);
    } catch (err) {
      setError('Shipment not found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>Track Shipment</Typography>
        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <TextField
            fullWidth
            label="Order ID (e.g., SHP-000001)"
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value)}
          />
          <Button variant="contained" onClick={handleTrack} disabled={loading}>
            Track
          </Button>
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        {shipment && (
          <Box sx={{ mt: 3 }}>
            <Typography variant="h6">Order: {shipment.orderNumber}</Typography>
            <Typography>Status: {shipment.status}</Typography>
            <Typography>Destination: {shipment.destination}</Typography>
            <Typography>Weight: {shipment.product?.weight} kg</Typography>
            <Typography>Price: ₺{shipment.price}</Typography>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default TrackShipment;
