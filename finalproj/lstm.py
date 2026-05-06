import os
import pandas as pd
import json
import numpy as np
from datetime import datetime, timedelta
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_squared_error, mean_absolute_error
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense

# Earth's gravitational parameter
mu = 398600.4418  # km^3/s^2

# Step 1: Data Extraction and Preprocessing (CSV next to this script — portable on any machine)
_SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
_CSV_PATH = os.path.join(_SCRIPT_DIR, "cleaned_dataset.csv")
data = pd.read_csv(_CSV_PATH)

# Function to extract orbital elements from TLE_LINE2
def extract_orbital_elements(tle_line2):
    inclination = float(tle_line2[8:16])   # Inclination [degrees]
    ra_asc_node = float(tle_line2[17:25])  # Right Ascension of Ascending Node [degrees]
    eccentricity = float('0.' + tle_line2[26:33])  # Eccentricity
    perigee_arg = float(tle_line2[34:42])  # Argument of Perigee [degrees]
    mean_anomaly = float(tle_line2[43:51]) # Mean Anomaly [degrees]
    mean_motion = float(tle_line2[52:63])  # Mean Motion [revolutions per day]

    return inclination, ra_asc_node, eccentricity, perigee_arg, mean_anomaly, mean_motion

# Function to extract Epoch (timing) from TLE_LINE1
def extract_epoch(tle_line1):
    year = int(tle_line1[18:20])
    if year < 57:  # Assuming TLE data after 1957
        year += 2000
    else:
        year += 1900
    day_of_year = float(tle_line1[20:32])
    
    # Convert to datetime
    epoch = datetime(year, 1, 1) + timedelta(days=day_of_year - 1)
    return epoch

# Apply the functions to extract orbital elements and timing (Epoch)
orbital_elements = data['TLE_LINE2'].apply(lambda x: extract_orbital_elements(x))
epochs = data['TLE_LINE1'].apply(lambda x: extract_epoch(x))

# Create DataFrame from extracted features
orbital_elements_df = pd.DataFrame(orbital_elements.tolist(), columns=['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion'])
orbital_elements_df['Epoch'] = epochs

# Concatenate with the original dataset
data_with_orbital_elements = pd.concat([data, orbital_elements_df], axis=1)

# Step 2: Prepare Data for LSTM Model
# Scale the data
scaler = MinMaxScaler(feature_range=(0, 1))
scaled_data = scaler.fit_transform(orbital_elements_df[['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion']])

# Reshape for LSTM [samples, time steps, features]
X = []
y = []

time_steps = 10  # Past 10 time steps for each prediction

for i in range(time_steps, len(scaled_data)):
    X.append(scaled_data[i-time_steps:i])
    y.append(scaled_data[i])

X, y = np.array(X), np.array(y)

# Step 3: Split Data for Training and Validation
validation_size = int(0.2 * len(X))
X_train, X_val = X[:-validation_size], X[-validation_size:]
y_train, y_val = y[:-validation_size], y[-validation_size:]

# Step 4: Build and Train the LSTM Model
model = Sequential()
model.add(LSTM(units=50, return_sequences=True, input_shape=(X.shape[1], X.shape[2])))
model.add(LSTM(units=50))
model.add(Dense(units=6))  # 6 output features (orbital elements)

model.compile(optimizer='adam', loss='mean_squared_error')
model.fit(X_train, y_train, epochs=50, batch_size=32)

# Step 5: Evaluate Accuracy on Validation Set
y_pred = model.predict(X_val)

# Calculate RMSE for each orbital element
rmse = np.sqrt(mean_squared_error(y_val, y_pred, multioutput='raw_values'))
overall_rmse = np.sqrt(mean_squared_error(y_val, y_pred))

# Step 6: Calculate Accuracy Metrics
# Set a tolerance level (e.g., 10% of the actual values)
tolerance = 0.1  # 10% tolerance

# Calculate the percentage of predictions within tolerance
within_tolerance = np.abs(y_val - y_pred) < tolerance
accuracy_within_tolerance = np.mean(within_tolerance) * 100  # Convert to percentage

# Set an acceptable error threshold (e.g., 10% relative error)
error_threshold = 0.1  # 10%

# Calculate relative errors
relative_errors = np.abs((y_val - y_pred) / y_val)
accuracy_based_on_relative_error = np.mean(relative_errors < error_threshold) * 100  # Convert to percentage

# Calculate overall accuracy
overall_accuracy = (accuracy_within_tolerance + accuracy_based_on_relative_error) / 2

# How many trajectories to export (first N rows of cleaned_dataset.csv, same order as the CSV)
NUM_PREDICTION_OBJECTS = 10

# Optional: map OBJECT_ID -> RCS_SIZE from the web app's data.json (same folder layout as the repo)
def _load_rcs_lookup():
    path = os.path.join(_SCRIPT_DIR, "data", "data.json")
    if not os.path.isfile(path):
        return {}
    try:
        dj = pd.read_json(path)
        if "OBJECT_ID" not in dj.columns or "RCS_SIZE" not in dj.columns:
            return {}
        return dj.set_index("OBJECT_ID")["RCS_SIZE"].to_dict()
    except Exception:
        return {}


_rcs_by_id = _load_rcs_lookup()

print("\n--- LSTM will export trajectories for these CSV rows (index = prediction slot) ---")
for i in range(NUM_PREDICTION_OBJECTS):
    row = data.iloc[i]
    oid = row.get("OBJECT_ID", "?")
    rcs = _rcs_by_id.get(oid, "(no RCS in data/data.json — run from finalproj or merge manually)")
    print(f"  [{i}] OBJECT_ID={oid!r}  OBJECT_NAME={row.get('OBJECT_NAME', '?')!r}  RCS_SIZE={rcs}")
print(f"(Change NUM_PREDICTION_OBJECTS in lstm.py to export more/fewer; training still uses the full CSV.)\n")

# Step 7: Make Predictions for Future Positions
predictions = []

# Predict the next position for the first NUM_PREDICTION_OBJECTS debris rows for 30 days
for i in range(NUM_PREDICTION_OBJECTS):
    debris_data = scaled_data[i:i+time_steps]
    debris_data = debris_data.reshape(1, time_steps, 6)
    
    future_positions = []
    
    for _ in range(30):  # Predict 30 future steps (one per day)
        predicted_position = model.predict(debris_data)
        future_positions.append(predicted_position[0])
        debris_data = np.append(debris_data[:, 1:, :], [[predicted_position[0]]], axis=1)  # Update input for next prediction
    
    # Rescale the predictions back to the original scale
    future_positions_rescaled = scaler.inverse_transform(future_positions)
    predictions.append([{"x": float(pos[0]), "y": float(pos[1]), "z": float(pos[2])} for pos in future_positions_rescaled])

# Step 8: Print and Save Predictions
# Save predictions to JSON in a Three.js-compatible format
with open(os.path.join(_SCRIPT_DIR, "predicted_positions.json"), "w") as f:
    json.dump(predictions, f)

print(
    f"Predicted positions for the next 30 days for {NUM_PREDICTION_OBJECTS} debris objects saved to JSON file."
)
print("RMSE for each orbital element:", rmse)
print("Overall RMSE:", overall_rmse)
print("Percentage of Predictions Within Tolerance:", accuracy_within_tolerance)
print("Percentage Accuracy Based on Relative Error:", accuracy_based_on_relative_error)
print("Overall Accuracy:", overall_accuracy)
