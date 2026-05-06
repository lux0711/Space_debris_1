import os
import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense

# Step 1: Data Extraction and Preprocessing
_SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
data = pd.read_csv(os.path.join(_SCRIPT_DIR, "cleaned_dataset.csv"))

# Function to extract orbital elements from TLE_LINE2
def extract_orbital_elements(tle_line2):
    inclination = float(tle_line2[8:16])   # Inclination [degrees]
    ra_asc_node = float(tle_line2[17:25])  # Right Ascension of Ascending Node [degrees]
    eccentricity = float('0.' + tle_line2[26:33])  # Eccentricity
    perigee_arg = float(tle_line2[34:42])  # Argument of Perigee [degrees]
    mean_anomaly = float(tle_line2[43:51]) # Mean Anomaly [degrees]
    mean_motion = float(tle_line2[52:63])  # Mean Motion [revolutions per day]

    return inclination, ra_asc_node, eccentricity, perigee_arg, mean_anomaly, mean_motion

# Apply the function to extract features from TLE_LINE2
orbital_elements = data['TLE_LINE2'].apply(lambda x: extract_orbital_elements(x))

# Create a DataFrame from the extracted features
orbital_elements_df = pd.DataFrame(orbital_elements.tolist(), columns=['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion'])

# Concatenate with the original dataset
data_with_orbital_elements = pd.concat([data, orbital_elements_df], axis=1)

# Step 2: Prepare the Data for LSTM
# Select features for LSTM model
features = ['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion']
X = data_with_orbital_elements[features].values

# Scale the data between 0 and 1
scaler = MinMaxScaler(feature_range=(0, 1))
X_scaled = scaler.fit_transform(X)

# Reshape data for LSTM (samples, timesteps, features)
X_scaled = np.reshape(X_scaled, (X_scaled.shape[0], 1, X_scaled.shape[1]))

# Step 3: Build and Train the LSTM Model
model = Sequential()
model.add(LSTM(50, return_sequences=True, input_shape=(1, len(features))))
model.add(LSTM(50))
model.add(Dense(1))  # Output layer for debris path prediction

# Compile the model
model.compile(optimizer='adam', loss='mean_squared_error')

# Train the model
model.fit(X_scaled, X_scaled[:, 0], epochs=10, batch_size=32)

# Step 4: Make Predictions
predictions = model.predict(X_scaled)

# Step 5: Expand predictions to match the original scaled data shape
# Create a placeholder array with zeros for other features, and insert predictions in the first column
predictions_expanded = np.zeros((predictions.shape[0], X_scaled.shape[2]))
predictions_expanded[:, 0] = predictions[:, 0]  # Place predictions in the first column

# Step 6: Invert scaling for predictions
predictions_inverted = scaler.inverse_transform(predictions_expanded)

# Print first 10 predictions (only the first column is relevant)
print(predictions_inverted[:10, 0])

model.save(os.path.join(_SCRIPT_DIR, "lstm.h5")) 