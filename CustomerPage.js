import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet } from 'react-native';

export default function CustomerPage() {
  const [customers, setCustomers] = useState([]);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' });

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await fetch('http://192.168.1.100:3000/customers'); // Replace with your development machine's IP address
      const data = await response.json();
      setCustomers(data.customers);
    } catch (error) {
      console.error('Error fetching customers:', error);
    }
  };

  const addCustomer = async () => {
    try {
      const response = await fetch('http://192.168.1.100:3000/customers', { // Replace with your development machine's IP address
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCustomer),
      });
      const data = await response.json();
      setCustomers([...customers, { ...newCustomer, id: data.id }]);
      setNewCustomer({ name: '', phone: '' });
      setShowAddCustomer(false);
    } catch (error) {
      console.error('Error adding customer:', error);
    }
  };

  return (
    <View style={styles.container}>
      {showAddCustomer ? (
        <View style={styles.addCustomerContainer}>
          <TextInput
            style={styles.input}
            placeholder="Name"
            value={newCustomer.name}
            onChangeText={(text) => setNewCustomer({ ...newCustomer, name: text })}
          />
          <TextInput
            style={styles.input}
            placeholder="Phone Number"
            value={newCustomer.phone}
            onChangeText={(text) => setNewCustomer({ ...newCustomer, phone: text })}
            keyboardType="phone-pad"
          />
          <TouchableOpacity onPress={addCustomer} style={styles.addButton}>
            <Text style={styles.addButtonText}>Add Customer</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={customers}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.customerItem}>
              <Text style={styles.customerText}>{item.name}</Text>
              <Text style={styles.customerText}>{item.phone}</Text>
            </View>
          )}
          ListHeaderComponent={
            <TouchableOpacity onPress={() => setShowAddCustomer(true)} style={styles.addButton}>
              <Text style={styles.addButtonText}>+ Add New Customer</Text>
            </TouchableOpacity>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  addCustomerContainer: {
    marginBottom: 20,
  },
  input: {
    height: 40,
    borderColor: 'gray',
    borderWidth: 1,
    marginBottom: 10,
    paddingHorizontal: 10,
  },
  addButton: {
    padding: 10,
    backgroundColor: '#6200EE',
    borderRadius: 5,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  customerItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  customerText: {
    fontSize: 16,
  },
});
