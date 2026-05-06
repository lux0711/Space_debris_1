# import pandas as pd
# import numpy as np
# from sklearn.preprocessing import MinMaxScaler
# from tensorflow.keras.models import Sequential
# from tensorflow.keras.layers import LSTM, Dense

# # Step 1: Data Extraction and Preprocessing
# # Load your dataset
# data = pd.read_csv("cleaned_dataset.csv")

# # Function to extract orbital elements from TLE_LINE2
# def extract_orbital_elements(tle_line2):
#     inclination = float(tle_line2[8:16])   # Inclination [degrees]
#     ra_asc_node = float(tle_line2[17:25])  # Right Ascension of Ascending Node [degrees]
#     eccentricity = float('0.' + tle_line2[26:33])  # Eccentricity
#     perigee_arg = float(tle_line2[34:42])  # Argument of Perigee [degrees]
#     mean_anomaly = float(tle_line2[43:51]) # Mean Anomaly [degrees]
#     mean_motion = float(tle_line2[52:63])  # Mean Motion [revolutions per day]

#     return inclination, ra_asc_node, eccentricity, perigee_arg, mean_anomaly, mean_motion

# # Apply the function to extract features from TLE_LINE2
# orbital_elements = data['TLE_LINE2'].apply(lambda x: extract_orbital_elements(x))

# # Create a DataFrame from the extracted features
# orbital_elements_df = pd.DataFrame(orbital_elements.tolist(), columns=['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion'])

# # Concatenate with the original dataset
# data_with_orbital_elements = pd.concat([data, orbital_elements_df], axis=1)

# # Step 2: Prepare the Data for LSTM
# # Select features for LSTM model
# features = ['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion']
# X = data_with_orbital_elements[features].values

# # Scale the data between 0 and 1
# scaler = MinMaxScaler(feature_range=(0, 1))
# X_scaled = scaler.fit_transform(X)

# # Reshape data for LSTM (samples, timesteps, features)
# X_scaled = np.reshape(X_scaled, (X_scaled.shape[0], 1, X_scaled.shape[1]))

# # Step 3: Build and Train the LSTM Model
# model = Sequential()
# model.add(LSTM(50, return_sequences=True, input_shape=(1, len(features))))
# model.add(LSTM(50))
# model.add(Dense(1))  # Output layer for debris path prediction

# # Compile the model
# model.compile(optimizer='adam', loss='mean_squared_error')

# # Train the model
# model.fit(X_scaled, X_scaled[:, 0], epochs=10, batch_size=32)

# # Step 4: Make Predictions
# predictions = model.predict(X_scaled)

# # Step 5: Expand predictions to match the original scaled data shape
# # Create a placeholder array with zeros for other features, and insert predictions in the first column
# predictions_expanded = np.zeros((predictions.shape[0], X_scaled.shape[2]))
# predictions_expanded[:, 0] = predictions[:, 0]  # Place predictions in the first column

# # Step 6: Invert scaling for predictions
# predictions_inverted = scaler.inverse_transform(predictions_expanded)

# # Print first 10 predictions (only the first column is relevant)
# print(predictions_inverted[:10, 0])

# model.save('lstm.h5') 




# import pandas as pd
# import numpy as np
# from sklearn.preprocessing import MinMaxScaler
# from tensorflow.keras.models import Sequential
# from tensorflow.keras.layers import LSTM, Dense

# # Step 1: Data Extraction and Preprocessing
# data = pd.read_csv("cleaned_dataset.csv")

# # Function to extract orbital elements from TLE_LINE2
# def extract_orbital_elements(tle_line2):
#     inclination = float(tle_line2[8:16])   # Inclination [degrees]
#     ra_asc_node = float(tle_line2[17:25])  # Right Ascension of Ascending Node [degrees]
#     eccentricity = float('0.' + tle_line2[26:33])  # Eccentricity
#     perigee_arg = float(tle_line2[34:42])  # Argument of Perigee [degrees]
#     mean_anomaly = float(tle_line2[43:51]) # Mean Anomaly [degrees]
#     mean_motion = float(tle_line2[52:63])  # Mean Motion [revolutions per day]

#     return inclination, ra_asc_node, eccentricity, perigee_arg, mean_anomaly, mean_motion

# # Apply the function to extract features from TLE_LINE2
# orbital_elements = data['TLE_LINE2'].apply(lambda x: extract_orbital_elements(x))

# # Create a DataFrame from the extracted features
# orbital_elements_df = pd.DataFrame(orbital_elements.tolist(), columns=['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion'])

# # Concatenate with the original dataset
# data_with_orbital_elements = pd.concat([data, orbital_elements_df], axis=1)

# # Step 2: Prepare the Data for LSTM
# # Select features for LSTM model (Input)
# features = ['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion']
# X = data_with_orbital_elements[features].values

# # Scale the data between 0 and 1
# scaler = MinMaxScaler(feature_range=(0, 1))
# X_scaled = scaler.fit_transform(X)

# # Reshape data for LSTM (samples, timesteps, features)
# X_scaled = np.reshape(X_scaled, (X_scaled.shape[0], 1, X_scaled.shape[1]))

# # Step 3: Build and Train the LSTM Model for Multi-Output Prediction
# model = Sequential()
# model.add(LSTM(50, return_sequences=True, input_shape=(1, len(features))))
# model.add(LSTM(50))
# model.add(Dense(len(features)))  # Output layer for all orbital elements

# # Compile the model
# model.compile(optimizer='adam', loss='mean_squared_error')

# # Train the model
# model.fit(X_scaled, X_scaled, epochs=10, batch_size=32)

# # Step 4: Make Predictions for All Features
# predictions = model.predict(X_scaled)

# # Step 5: Invert scaling for predictions
# predictions_inverted = scaler.inverse_transform(predictions)

# # Print first 10 predictions for all features (each row represents one debris, each column represents a feature)
# print(predictions_inverted[:10])

# model.save('lstm_multi_feature.h5')



# import pandas as pd
# import numpy as np
# from sklearn.preprocessing import MinMaxScaler
# from tensorflow.keras.models import Sequential
# from tensorflow.keras.layers import LSTM, Dense

# # Step 1: Data Extraction and Preprocessing
# # Load your dataset
# data = pd.read_csv("cleaned_dataset.csv")

# # Function to extract orbital elements from TLE_LINE2
# def extract_orbital_elements(tle_line2):
#     inclination = float(tle_line2[8:16])   # Inclination [degrees]
#     ra_asc_node = float(tle_line2[17:25])  # Right Ascension of Ascending Node [degrees]
#     eccentricity = float('0.' + tle_line2[26:33])  # Eccentricity
#     perigee_arg = float(tle_line2[34:42])  # Argument of Perigee [degrees]
#     mean_anomaly = float(tle_line2[43:51]) # Mean Anomaly [degrees]
#     mean_motion = float(tle_line2[52:63])  # Mean Motion [revolutions per day]

#     return inclination, ra_asc_node, eccentricity, perigee_arg, mean_anomaly, mean_motion

# # Apply the function to extract features from TLE_LINE2
# orbital_elements = data['TLE_LINE2'].apply(lambda x: extract_orbital_elements(x))

# # Create a DataFrame from the extracted features
# orbital_elements_df = pd.DataFrame(orbital_elements.tolist(), columns=['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion'])

# # Concatenate with the original dataset
# data_with_orbital_elements = pd.concat([data, orbital_elements_df], axis=1)

# # Step 2: Prepare the Data for LSTM
# # Select features for LSTM model
# features = ['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion']
# X = data_with_orbital_elements[features].values

# # Scale the data between 0 and 1
# scaler = MinMaxScaler(feature_range=(0, 1))
# X_scaled = scaler.fit_transform(X)

# # Reshape data for LSTM (samples, timesteps, features)
# X_scaled = np.reshape(X_scaled, (X_scaled.shape[0], 1, X_scaled.shape[1]))

# # Step 3: Build and Train the LSTM Model
# model = Sequential()
# model.add(LSTM(50, return_sequences=True, input_shape=(1, len(features))))
# model.add(LSTM(50))
# model.add(Dense(1))  # Output layer for debris path prediction

# # Compile the model
# model.compile(optimizer='adam', loss='mean_squared_error')

# # Train the model
# model.fit(X_scaled, X_scaled[:, 0], epochs=10, batch_size=32)

# # Step 4: Make Predictions
# predictions = model.predict(X_scaled)

# # Step 5: Expand predictions to match the original scaled data shape
# # Create a placeholder array with zeros for other features, and insert predictions in the first column
# predictions_expanded = np.zeros((predictions.shape[0], X_scaled.shape[2]))
# predictions_expanded[:, 0] = predictions[:, 0]  # Place predictions in the first column

# # Step 6: Invert scaling for predictions
# predictions_inverted = scaler.inverse_transform(predictions_expanded)

# # Step 7: Convert predicted orbital elements to 3D position (Cartesian coordinates)

# # Helper functions for conversion
# mu = 398600.4418  # Earth's gravitational parameter, km^3/s^2 (GM of Earth)

# def mean_anomaly_to_true_anomaly(M, e, tol=1e-6):
#     E = M
#     while True:
#         E_new = E + (M - E + e * np.sin(E)) / (1 - e * np.cos(E))
#         if abs(E_new - E) < tol:
#             break
#         E = E_new
#     true_anomaly = 2 * np.arctan2(np.sqrt(1 + e) * np.sin(E/2), np.sqrt(1 - e) * np.cos(E/2))
#     return true_anomaly

# def orbital_elements_to_position(inclination, RA_Asc_Node, eccentricity, perigee_arg, mean_anomaly, mean_motion):
#     n_rad = mean_motion * 2 * np.pi / 86400
#     a = (mu / (n_rad**2))**(1/3)
#     true_anomaly = mean_anomaly_to_true_anomaly(mean_anomaly, eccentricity)
#     r = a * (1 - eccentricity**2) / (1 + eccentricity * np.cos(true_anomaly))
#     x_orbital = r * np.cos(true_anomaly)
#     y_orbital = r * np.sin(true_anomaly)
#     z_orbital = 0
    
#     cos_RAAN = np.cos(RA_Asc_Node)
#     sin_RAAN = np.sin(RA_Asc_Node)
#     cos_incl = np.cos(inclination)
#     sin_incl = np.sin(inclination)
#     cos_arg_perigee = np.cos(perigee_arg)
#     sin_arg_perigee = np.sin(perigee_arg)
    
#     rotation_matrix = np.array([
#         [cos_RAAN * cos_arg_perigee - sin_RAAN * sin_arg_perigee * cos_incl, -cos_RAAN * sin_arg_perigee - sin_RAAN * cos_arg_perigee * cos_incl, sin_RAAN * sin_incl],
#         [sin_RAAN * cos_arg_perigee + cos_RAAN * sin_arg_perigee * cos_incl, -sin_RAAN * sin_arg_perigee + cos_RAAN * cos_arg_perigee * cos_incl, -cos_RAAN * sin_incl],
#         [sin_incl * sin_arg_perigee, sin_incl * cos_arg_perigee, cos_incl]
#     ])
    
#     position_orbital = np.array([x_orbital, y_orbital, z_orbital])
#     position_eci = np.dot(rotation_matrix, position_orbital)
    
#     return position_eci

# # Step 8: Use the predictions to calculate 3D position for each data point
# predicted_positions = []
# for i in range(predictions_inverted.shape[0]):
#     inclination = np.radians(predictions_inverted[i, 0])  # Inclination
#     RA_Asc_Node = np.radians(predictions_inverted[i, 1])  # RA Ascending Node
#     eccentricity = predictions_inverted[i, 2]  # Eccentricity
#     perigee_arg = np.radians(predictions_inverted[i, 3])  # Perigee Arg
#     mean_anomaly = np.radians(predictions_inverted[i, 4])  # Mean Anomaly
#     mean_motion = predictions_inverted[i, 5]  # Mean Motion
    
#     position_eci = orbital_elements_to_position(inclination, RA_Asc_Node, eccentricity, perigee_arg, mean_anomaly, mean_motion)
#     predicted_positions.append(position_eci)

# predicted_positions = np.array(predicted_positions)

# # Step 9: Print the first few predicted positions (in 3D Cartesian coordinates)
# print("First 10 predicted debris positions (in ECI frame):")
# for i in range(10):
#     print(f"Position {i+1}: x = {predicted_positions[i, 0]:.2f} km, y = {predicted_positions[i, 1]:.2f} km, z = {predicted_positions[i, 2]:.2f} km")



# import pandas as pd
# import numpy as np
# from datetime import datetime, timedelta
# from sklearn.preprocessing import MinMaxScaler
# from tensorflow.keras.models import Sequential
# from tensorflow.keras.layers import LSTM, Dense

# # Earth's gravitational parameter
# mu = 398600.4418  # km^3/s^2

# # Step 1: Data Extraction and Preprocessing
# # Load your dataset
# data = pd.read_csv("cleaned_dataset.csv")

# # Function to extract orbital elements from TLE_LINE2
# def extract_orbital_elements(tle_line2):
#     inclination = float(tle_line2[8:16])   # Inclination [degrees]
#     ra_asc_node = float(tle_line2[17:25])  # Right Ascension of Ascending Node [degrees]
#     eccentricity = float('0.' + tle_line2[26:33])  # Eccentricity
#     perigee_arg = float(tle_line2[34:42])  # Argument of Perigee [degrees]
#     mean_anomaly = float(tle_line2[43:51]) # Mean Anomaly [degrees]
#     mean_motion = float(tle_line2[52:63])  # Mean Motion [revolutions per day]

#     return inclination, ra_asc_node, eccentricity, perigee_arg, mean_anomaly, mean_motion

# # Function to extract Epoch (timing) from TLE_LINE1
# def extract_epoch(tle_line1):
#     year = int(tle_line1[18:20])
#     if year < 57:  # Assuming TLE data after 1957
#         year += 2000
#     else:
#         year += 1900
#     day_of_year = float(tle_line1[20:32])
    
#     # Convert to datetime
#     epoch = datetime(year, 1, 1) + timedelta(days=day_of_year - 1)
#     return epoch

# # Apply the functions to extract orbital elements and timing (Epoch)
# orbital_elements = data['TLE_LINE2'].apply(lambda x: extract_orbital_elements(x))
# epochs = data['TLE_LINE1'].apply(lambda x: extract_epoch(x))

# # Create DataFrame from extracted features
# orbital_elements_df = pd.DataFrame(orbital_elements.tolist(), columns=['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion'])
# orbital_elements_df['Epoch'] = epochs

# # Concatenate with the original dataset
# data_with_orbital_elements = pd.concat([data, orbital_elements_df], axis=1)

# # Step 2: Prepare the Data for LSTM
# # Select features for LSTM model
# features = ['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion']
# X = data_with_orbital_elements[features].values

# # Scale the data between 0 and 1
# scaler = MinMaxScaler(feature_range=(0, 1))
# X_scaled = scaler.fit_transform(X)

# # Reshape data for LSTM (samples, timesteps, features)
# X_scaled = np.reshape(X_scaled, (X_scaled.shape[0], 1, X_scaled.shape[1]))

# # Step 3: Build and Train the LSTM Model
# model = Sequential()
# model.add(LSTM(50, return_sequences=True, input_shape=(1, len(features))))
# model.add(LSTM(50))
# model.add(Dense(1))  # Output layer for debris path prediction

# # Compile the model
# model.compile(optimizer='adam', loss='mean_squared_error')

# # Train the model
# model.fit(X_scaled, X_scaled[:, 0], epochs=10, batch_size=32)

# # Step 4: Make Predictions
# predictions = model.predict(X_scaled)

# # Step 5: Expand predictions to match the original scaled data shape
# predictions_expanded = np.zeros((predictions.shape[0], X_scaled.shape[2]))
# predictions_expanded[:, 0] = predictions[:, 0]  # Place predictions in the first column

# # Step 6: Invert scaling for predictions
# predictions_inverted = scaler.inverse_transform(predictions_expanded)

# # Step 7: Convert predicted orbital elements to 3D position (Cartesian coordinates)

# # Helper functions for conversion
# def mean_anomaly_to_true_anomaly(M, e, tol=1e-6):
#     E = M
#     while True:
#         E_new = E + (M - E + e * np.sin(E)) / (1 - e * np.cos(E))
#         if abs(E_new - E) < tol:
#             break
#         E = E_new
#     true_anomaly = 2 * np.arctan2(np.sqrt(1 + e) * np.sin(E/2), np.sqrt(1 - e) * np.cos(E/2))
#     return true_anomaly

# def orbital_elements_to_position(inclination, RA_Asc_Node, eccentricity, perigee_arg, mean_anomaly, mean_motion):
#     n_rad = mean_motion * 2 * np.pi / 86400  # Convert to radians per second
#     a = (mu / (n_rad**2))**(1/3)  # Semi-major axis
#     true_anomaly = mean_anomaly_to_true_anomaly(mean_anomaly, eccentricity)
#     r = a * (1 - eccentricity**2) / (1 + eccentricity * np.cos(true_anomaly))
    
#     x_orbital = r * np.cos(true_anomaly)
#     y_orbital = r * np.sin(true_anomaly)
#     z_orbital = 0  # No Z component in orbital plane

#     # Compute rotation matrix
#     cos_RAAN = np.cos(RA_Asc_Node)
#     sin_RAAN = np.sin(RA_Asc_Node)
#     cos_incl = np.cos(inclination)
#     sin_incl = np.sin(inclination)
#     cos_arg_perigee = np.cos(perigee_arg)
#     sin_arg_perigee = np.sin(perigee_arg)

#     rotation_matrix = np.array([
#         [cos_RAAN * cos_arg_perigee - sin_RAAN * sin_arg_perigee * cos_incl, -cos_RAAN * sin_arg_perigee - sin_RAAN * cos_arg_perigee * cos_incl, sin_RAAN * sin_incl],
#         [sin_RAAN * cos_arg_perigee + cos_RAAN * sin_arg_perigee * cos_incl, -sin_RAAN * sin_arg_perigee + cos_RAAN * cos_arg_perigee * cos_incl, -cos_RAAN * sin_incl],
#         [sin_incl * sin_arg_perigee, sin_incl * cos_arg_perigee, cos_incl]
#     ])
    
#     position_orbital = np.array([x_orbital, y_orbital, z_orbital])
#     position_eci = np.dot(rotation_matrix, position_orbital)

#     return position_eci

# # Step 8: Use the predictions to calculate 3D position for each data point
# predicted_positions = []
# for i in range(predictions_inverted.shape[0]):
#     inclination = np.radians(predictions_inverted[i, 0])  # Inclination
#     RA_Asc_Node = np.radians(predictions_inverted[i, 1])  # RA Ascending Node
#     eccentricity = predictions_inverted[i, 2]  # Eccentricity
#     perigee_arg = np.radians(predictions_inverted[i, 3])  # Perigee Arg
#     mean_anomaly = np.radians(predictions_inverted[i, 4])  # Mean Anomaly
#     mean_motion = predictions_inverted[i, 5]  # Mean Motion
    
#     position_eci = orbital_elements_to_position(inclination, RA_Asc_Node, eccentricity, perigee_arg, mean_anomaly, mean_motion)
#     predicted_positions.append(position_eci)

# predicted_positions = np.array(predicted_positions)

# # Step 9: Print the first few predicted positions (in 3D Cartesian coordinates) with timestamps
# print("First 10 predicted debris positions (in ECI frame) with timestamps:")
# for i in range(10):
#     print(f"Epoch: {data_with_orbital_elements['Epoch'].iloc[i]}, Position {i+1}: x = {predicted_positions[i, 0]:.2f} km, y = {predicted_positions[i, 1]:.2f} km, z = {predicted_positions[i, 2]:.2f} km")



# import pandas as pd
# import json
# import numpy as np
# from datetime import datetime, timedelta
# from sklearn.preprocessing import MinMaxScaler
# from tensorflow.keras.models import Sequential
# from tensorflow.keras.layers import LSTM, Dense

# # Earth's gravitational parameter
# mu = 398600.4418  # km^3/s^2

# # Step 1: Data Extraction and Preprocessing
# data = pd.read_csv("cleaned_dataset.csv")

# # Function to extract orbital elements from TLE_LINE2
# def extract_orbital_elements(tle_line2):
#     inclination = float(tle_line2[8:16])   # Inclination [degrees]
#     ra_asc_node = float(tle_line2[17:25])  # Right Ascension of Ascending Node [degrees]
#     eccentricity = float('0.' + tle_line2[26:33])  # Eccentricity
#     perigee_arg = float(tle_line2[34:42])  # Argument of Perigee [degrees]
#     mean_anomaly = float(tle_line2[43:51]) # Mean Anomaly [degrees]
#     mean_motion = float(tle_line2[52:63])  # Mean Motion [revolutions per day]

#     return inclination, ra_asc_node, eccentricity, perigee_arg, mean_anomaly, mean_motion

# # Function to extract Epoch (timing) from TLE_LINE1
# def extract_epoch(tle_line1):
#     year = int(tle_line1[18:20])
#     if year < 57:  # Assuming TLE data after 1957
#         year += 2000
#     else:
#         year += 1900
#     day_of_year = float(tle_line1[20:32])
    
#     # Convert to datetime
#     epoch = datetime(year, 1, 1) + timedelta(days=day_of_year - 1)
#     return epoch

# # Apply the functions to extract orbital elements and timing (Epoch)
# orbital_elements = data['TLE_LINE2'].apply(lambda x: extract_orbital_elements(x))
# epochs = data['TLE_LINE1'].apply(lambda x: extract_epoch(x))

# # Create DataFrame from extracted features
# orbital_elements_df = pd.DataFrame(orbital_elements.tolist(), columns=['Inclination', 'RA_Asc_Node', 'Eccentricity', 'Perigee_Arg', 'Mean_Anomaly', 'Mean_Motion'])
# orbital_elements_df['Epoch'] = epochs

# # Concatenate with the original dataset
# data_with_orbital_elements = pd.concat([data, orbital_elements_df], axis=1)

# # Step 2: Helper function for predicting future positions based on future time
# def predict_future_position(inclination, RA_Asc_Node, eccentricity, perigee_arg, mean_anomaly, mean_motion, current_epoch, future_epoch):
#     # Compute the time difference (in seconds)
#     delta_t = (future_epoch - current_epoch).total_seconds()

#     # Convert mean motion to radians per second
#     mean_motion_rad_per_sec = mean_motion * 2 * np.pi / 86400

#     # Update mean anomaly based on time elapsed (delta_t)
#     delta_anomaly = (mean_motion_rad_per_sec * delta_t) % (2 * np.pi)  # Wrap within 0 to 2pi
#     future_mean_anomaly = (mean_anomaly + delta_anomaly) % (2 * np.pi)

#     # Use the orbital elements to calculate 3D position at the future epoch
#     return orbital_elements_to_position(
#         np.radians(inclination), 
#         np.radians(RA_Asc_Node), 
#         eccentricity, 
#         np.radians(perigee_arg), 
#         future_mean_anomaly, 
#         mean_motion
#     )

# # Helper function to convert orbital elements to 3D position (same as in previous code)
# def mean_anomaly_to_true_anomaly(M, e, tol=1e-6):
#     E = M
#     while True:
#         E_new = E + (M - E + e * np.sin(E)) / (1 - e * np.cos(E))
#         if abs(E_new - E) < tol:
#             break
#         E = E_new
#     true_anomaly = 2 * np.arctan2(np.sqrt(1 + e) * np.sin(E/2), np.sqrt(1 - e) * np.cos(E/2))
#     return true_anomaly

# def orbital_elements_to_position(inclination, RA_Asc_Node, eccentricity, perigee_arg, mean_anomaly, mean_motion):
#     n_rad = mean_motion * 2 * np.pi / 86400  # Convert to radians per second
#     a = (mu / (n_rad**2))**(1/3)  # Semi-major axis
#     true_anomaly = mean_anomaly_to_true_anomaly(mean_anomaly, eccentricity)
#     r = a * (1 - eccentricity**2) / (1 + eccentricity * np.cos(true_anomaly))
    
#     x_orbital = r * np.cos(true_anomaly)
#     y_orbital = r * np.sin(true_anomaly)
#     z_orbital = 0  # No Z component in orbital plane

#     # Compute rotation matrix
#     cos_RAAN = np.cos(RA_Asc_Node)
#     sin_RAAN = np.sin(RA_Asc_Node)
#     cos_incl = np.cos(inclination)
#     sin_incl = np.sin(inclination)
#     cos_arg_perigee = np.cos(perigee_arg)
#     sin_arg_perigee = np.sin(perigee_arg)

#     rotation_matrix = np.array([
#         [cos_RAAN * cos_arg_perigee - sin_RAAN * sin_arg_perigee * cos_incl, -cos_RAAN * sin_arg_perigee - sin_RAAN * cos_arg_perigee * cos_incl, sin_RAAN * sin_incl],
#         [sin_RAAN * cos_arg_perigee + cos_RAAN * sin_arg_perigee * cos_incl, -sin_RAAN * sin_arg_perigee + cos_RAAN * cos_arg_perigee * cos_incl, -cos_RAAN * sin_incl],
#         [sin_incl * sin_arg_perigee, sin_incl * cos_arg_perigee, cos_incl]
#     ])
    
#     position_orbital = np.array([x_orbital, y_orbital, z_orbital])
#     position_eci = np.dot(rotation_matrix, position_orbital)

#     return position_eci

# # Step 3: Predict Future Debris Positions
# future_positions = []
# future_dates = []

# # Choose a future time interval (e.g., 1 day into the future for each debris object)
# for i in range(len(data_with_orbital_elements)):
#     current_epoch = data_with_orbital_elements['Epoch'].iloc[i]
#     future_epoch = current_epoch + timedelta(days=365)  # Change days=1 for desired future interval
    
#     # Get the current orbital elements
#     inclination = data_with_orbital_elements['Inclination'].iloc[i]
#     RA_Asc_Node = data_with_orbital_elements['RA_Asc_Node'].iloc[i]
#     eccentricity = data_with_orbital_elements['Eccentricity'].iloc[i]
#     perigee_arg = data_with_orbital_elements['Perigee_Arg'].iloc[i]
#     mean_anomaly = np.radians(data_with_orbital_elements['Mean_Anomaly'].iloc[i])  # Convert to radians
#     mean_motion = data_with_orbital_elements['Mean_Motion'].iloc[i]

#     # Predict the future position for this object
#     future_position = predict_future_position(
#         inclination, RA_Asc_Node, eccentricity, perigee_arg, mean_anomaly, mean_motion, current_epoch, future_epoch
#     )

#     future_positions.append(future_position)
#     future_dates.append(future_epoch)

# # Step 4: Print Predicted Future Positions
# print("Predicted debris positions (in ECI frame) for future times:")
# for i in range(10):
#     print(f"Future Epoch: {future_dates[i]}, Position {i+1}: x = {future_positions[i][0]:.2f} km, y = {future_positions[i][1]:.2f} km, z = {future_positions[i][2]:.2f} km")

# predicted_positions = np.random.rand(10, 3)  # Replace this with your model's predicted data

# # Convert the NumPy array to a list of dictionaries with x, y, z keys
# predicted_positions_list = [{"x": float(pos[0]), "y": float(pos[1]), "z": float(pos[2])} for pos in predicted_positions]

# # Save the predicted positions to a JSON file
# with open('predicted_positions.json', 'w') as f:
#     json.dump(predicted_positions_list, f)

# print("Predicted positions saved to JSON file.")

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

# Step 1: Data Extraction and Preprocessing
data = pd.read_csv("cleaned_dataset.csv")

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
model.fit(X_train, y_train, epochs=10, batch_size=32)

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


# Step 7: Make Predictions for Future Positions
predictions = []

# Choose 50 random debris and predict 10 future positions each
for i in range(10):
    debris_data = scaled_data[i:i+time_steps]
    debris_data = debris_data.reshape(1, time_steps, 6)
    
    future_positions = []
    
    for _ in range(10):  # Predict 10 future steps
        predicted_position = model.predict(debris_data)
        future_positions.append(predicted_position[0])
        debris_data = np.append(debris_data[:, 1:, :], [[predicted_position[0]]], axis=1)  # Update input for next prediction
    
    # Rescale the predictions back to the original scale
    future_positions_rescaled = scaler.inverse_transform(future_positions)
    predictions.append(future_positions_rescaled)

# Step 8: Print and Save Predictions
predicted_positions_list = [{"x": float(pos[0]), "y": float(pos[1]), "z": float(pos[2])} for pos in predictions[0]]  # Example for 1 debris object

# Save predictions to JSON
with open('predicted_positions.json', 'w') as f:
    json.dump(predicted_positions_list, f)

print("Predicted positions for 50 debris objects saved to JSON file.")
print("RMSE for each orbital element:", rmse)
print("Overall RMSE:", overall_rmse)
print("Percentage of Predictions Within Tolerance:", accuracy_within_tolerance)
print("Percentage Accuracy Based on Relative Error:", accuracy_based_on_relative_error)
print("Overall Accuracy:", overall_accuracy)


