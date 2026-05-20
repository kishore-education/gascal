import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, FlatList, TextInput, Image, TouchableOpacity, Button, Platform, SafeAreaView, Share, ScrollView } from 'react-native';
import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import NewPage from './NewPage'; // Import the new page
import CustomerPage from './CustomerPage'; // Import the customer page

// Sample product data with images
const initialProducts = [
  { id: '1', name: 'TOTAL 12KG', price: 1150, image: 'https://i.ibb.co/d6vR1tc/image.png' },
  { id: '2', name: 'Total 17kg', price: 1600, image: 'https://i.ibb.co/5s0y9HS/69175-removebg-preview.png' },
  { id: '3', name: 'Super 12kg', price: 1180, image: 'https://i.ibb.co/zx9RnM1/image.png' },
  { id: '4', name: 'Super 17kg', price: 1600, image: 'https://i.ibb.co/mBMSHmN/supergas-cylinder-17kg-500x500-removebg-preview.png' },
  { id: '7', name: 'Bharath 5kg', price: 650, image: 'https://i.ibb.co/xjn26SL/mini-removebg-preview.png' },
  { id: '9', name: 'Bharath 19kg', price: 1900, image: 'https://i.ibb.co/QvYycsg/0p3bn4m4.png' }
];

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Home">
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="NewPage" component={NewPage} />
        <Stack.Screen name="CustomerPage" component={CustomerPage} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function HomeScreen({ navigation }) {
  const [products, setProducts] = useState(initialProducts);
  const [quantities, setQuantities] = useState({});
  const [previousQuantities, setPreviousQuantities] = useState({});
  const [totalPrice, setTotalPrice] = useState(0);
  const [editingProductId, setEditingProductId] = useState(null);
  const [editingPrice, setEditingPrice] = useState({});
  const [calculatorInput, setCalculatorInput] = useState('');
  const [calculatorResult, setCalculatorResult] = useState(0);
  const [loadedQuantities, setLoadedQuantities] = useState({});
  const [editingLoadedQuantityId, setEditingLoadedQuantityId] = useState(null);
  const [editingLoadedQuantity, setEditingLoadedQuantity] = useState({});

  const textInputRef = React.createRef();

  useEffect(() => {
    const loadPricesAndQuantities = async () => {
      try {
        const storedPrices = await AsyncStorage.getItem('productPrices');
        const storedQuantities = await AsyncStorage.getItem('productQuantities');
        const storedLoadedQuantities = await AsyncStorage.getItem('loadedQuantities');
        if (storedPrices) {
          const parsedPrices = JSON.parse(storedPrices);
          setProducts(products.map(product => ({
            ...product,
            price: parsedPrices[product.id] || product.price,
          })));
        }
        if (storedQuantities) {
          setQuantities(JSON.parse(storedQuantities));
        }
        if (storedLoadedQuantities) {
          setLoadedQuantities(JSON.parse(storedLoadedQuantities));
        }
      } catch (error) {
        console.error('Error loading prices and quantities:', error);
      }
    };
    loadPricesAndQuantities();
  }, []);

  useEffect(() => {
    const total = products.reduce((sum, product) => {
      const quantity = quantities[product.id] || 0;
      return sum + product.price * quantity;
    }, 0) + calculatorResult;
    setTotalPrice(total);
  }, [quantities, products, calculatorResult]);

  const handleQuantityChange = async (id, value) => {
    const updatedQuantities = {
      ...quantities,
      [id]: parseInt(value) || 0,
    };
    setQuantities(updatedQuantities);
    await AsyncStorage.setItem('productQuantities', JSON.stringify(updatedQuantities));
  };

  const handlePriceChange = (id, value) => {
    setEditingPrice({
      ...editingPrice,
      [id]: parseFloat(value) || 0,
    });
  };

  const toggleEdit = async (id) => {
    if (editingProductId === id) {
      const updatedProducts = products.map(product => 
        product.id === id ? { ...product, price: editingPrice[id] || product.price } : product
      );
      setProducts(updatedProducts);
      setEditingProductId(null);

      // Save prices to AsyncStorage
      const pricesToStore = updatedProducts.reduce((acc, product) => {
        acc[product.id] = product.price;
        return acc;
      }, {});
      await AsyncStorage.setItem('productPrices', JSON.stringify(pricesToStore));
    } else {
      setEditingProductId(id);
      setEditingPrice({
        ...editingPrice,
        [id]: products.find(product => product.id === id)?.price || 0,
      });
    }
  };

  const clearQuantities = () => {
    setPreviousQuantities(quantities);
    setQuantities({});
    setCalculatorInput(''); // Clear calculator input
    setCalculatorResult(0); // Clear calculator result
    AsyncStorage.removeItem('productQuantities');
  };

  const undoClearQuantities = () => {
    setQuantities(previousQuantities);
  };

  const shareReport = async () => {
    if (Platform.OS !== 'web') {
      const reportContent = products
        .filter(product => (quantities[product.id] || 0) > 0)
        .map(product => {
          const quantity = quantities[product.id] || 0;
          return `${product.name}: ₹${product.price} x ${quantity} = ₹${product.price * quantity}`;
        }).join('\n');
      
      const calculatorContent = `\n\nCalculator Expression: ${calculatorInput}\nResult: ₹${calculatorResult}`;
      const totalContent = `\n\nTotal Price: ₹${totalPrice}`;
      
      if (reportContent || calculatorInput) {
        try {
          await Share.share({
            message: reportContent + calculatorContent + totalContent,
          });
        } catch (error) {
          alert('Error sharing report: ' + error.message);
        }
      } else {
        alert('No products or calculator expression to share.');
      }
    } else {
      alert('Sharing is not available on web.');
    }
  };

  const handleCalculatorInputChange = (value) => {
    setCalculatorInput(value);
    calculateExpression(value); // Automatically calculate when input changes
    // Ensure the keyboard is shown
    if (textInputRef.current) {
      textInputRef.current.focus();
    }
  };

  const calculateExpression = (input) => {
    try {
      const result = eval(input);
      setCalculatorResult(isNaN(result) ? 0 : result); // Set to 0 if the result is NaN
    } catch (error) {
      setCalculatorResult(0); // Set to 0 if the expression is invalid
    }
  };

  const handleCalculatorButtonPress = (symbol) => {
    setCalculatorInput((prevInput) => {
      const newInput = prevInput + symbol;
      calculateExpression(newInput);
      // Ensure the keyboard is shown
      if (textInputRef.current) {
        textInputRef.current.focus();
      }
      return newInput;
    });
  };

  const handleLoadedQuantityChange = async (id, value) => {
    setEditingLoadedQuantity({
      ...editingLoadedQuantity,
      [id]: parseInt(value) || 0,
    });
  };

  const toggleEditLoadedQuantity = async (id) => {
    if (editingLoadedQuantityId === id) {
      const updatedLoadedQuantities = {
        ...loadedQuantities,
        [id]: editingLoadedQuantity[id] || loadedQuantities[id],
      };
      setLoadedQuantities(updatedLoadedQuantities);
      setEditingLoadedQuantityId(null);

      // Save loaded quantities to AsyncStorage
      await AsyncStorage.setItem('loadedQuantities', JSON.stringify(updatedLoadedQuantities));
    } else {
      setEditingLoadedQuantityId(id);
      setEditingLoadedQuantity({
        ...editingLoadedQuantity,
        [id]: loadedQuantities[id] || 0,
      });
    }
  };

  const clearLoadedQuantities = () => {
    setLoadedQuantities({});
    AsyncStorage.removeItem('loadedQuantities');
  };

  return (
    <SafeAreaView style={styles.container}>
      
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.product}>
            <Image source={{ uri: item.image }} style={styles.image} />
            <View style={styles.productDetails}>
              <Text>{item.name}</Text>
              <View style={styles.priceContainer}>
                {editingProductId === item.id ? (
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="Price"
                    value={editingPrice[item.id]?.toString()}
                    onChangeText={(value) => handlePriceChange(item.id, value)}
                  />
                ) : (
                  <Text>₹{item.price}</Text>
                )}
                <TouchableOpacity onPress={() => toggleEdit(item.id)} style={styles.editButton}>
                  <Text style={styles.editButtonText}>{editingProductId === item.id ? "Save" : "Edit"}</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.priceContainer}>
                {editingLoadedQuantityId === item.id ? (
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="Loaded Quantity"
                    value={editingLoadedQuantity[item.id]?.toString()}
                    onChangeText={(value) => handleLoadedQuantityChange(item.id, value)}
                  />
                ) : (
                  <Text>Loaded: {loadedQuantities[item.id]}</Text>
                )}
                <TouchableOpacity onPress={() => toggleEditLoadedQuantity(item.id)} style={styles.editButton}>
                  <Text style={styles.editButtonText}>{editingLoadedQuantityId === item.id ? "Save" : "Edit"}</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="Quantity"
                value={quantities[item.id]?.toString() || ''}
                onChangeText={(value) => handleQuantityChange(item.id, value)}
              />
            </View>
          </View>
        )}
        ListFooterComponent={
          <View>
            <View style={styles.calculatorContainer}>
              <Text style={styles.calculatorTitle}>Simple Calculator</Text>
              <TextInput
                ref={textInputRef}
                style={styles.calculatorInput}
                placeholder="Enter expression"
                value={calculatorInput}
                onChangeText={handleCalculatorInputChange}
                keyboardType="numeric" // Ensure numeric keyboard
                inputMode="numeric" // Ensure numeric input mode
                autoFocus={true} // Ensure the keyboard is always shown
              />
              <View style={styles.buttonRow}>
                <TouchableOpacity onPress={() => handleCalculatorButtonPress('+')} style={styles.calcButton}>
                  <Text style={styles.calcButtonText}>+</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCalculatorButtonPress('-')} style={styles.calcButton}>
                  <Text style={styles.calcButtonText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCalculatorButtonPress('*')} style={styles.calcButton}>
                  <Text style={styles.calcButtonText}>*</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => handleCalculatorButtonPress('/')} style={styles.calcButton}>
                  <Text style={styles.calcButtonText}>/</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.calculatorResult}>Result: ₹{calculatorResult}</Text>
              <Text style={styles.footerText}>THIS APP IS CREATED BY KISHORE</Text>
            </View>
            <View style={styles.calculatorContainer}>
              <Text style={styles.footerText}>THIS APP IS CREATED BY KISHORE</Text>
            </View>
          </View>
        }
      />
      <View style={styles.totalContainer}>
        <Text style={styles.totalText}>Total Price: ₹{totalPrice}</Text>
        <ScrollView horizontal={true} style={styles.buttonScrollContainer}>
          <View style={styles.buttonContainer}>
            <TouchableOpacity onPress={clearQuantities} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>Clear Quantities</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={undoClearQuantities} style={styles.undoButton}>
              <Text style={styles.undoButtonText}>Undo</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={clearLoadedQuantities} style={styles.clearButton}>
              <Text style={styles.clearButtonText}>Clear Loaded</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={shareReport} style={styles.shareButton}>
              <Text style={styles.shareButtonText}>Share Report</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('NewPage')} style={styles.navigateButton}>
              <Text style={styles.navigateButtonText}>Go to New Page</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('CustomerPage')} style={styles.navigateButton}>
              <Text style={styles.navigateButtonText}>Go to Customer Page</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  appBar: {
    width: '100%',
    height: 60,
    backgroundColor: '#6200EE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  appBarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  product: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 40, // Increased spacing
  },
  productDetails: {
    flex: 1,
    marginLeft: 10,
  },
  image: {
    width: 200, // Doubled width
    height: 200, // Doubled height
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    height: 40,
    borderColor: 'gray',
    borderWidth: 1,
    width: 60,
    textAlign: 'center',
    marginVertical: 5,
  },
  calculatorInput: {
    height: 50, // Increased height
    borderColor: 'gray',
    borderWidth: 1,
    width: '80%', // Increased width
    textAlign: 'center',
    marginVertical: 10,
  },
  editButton: {
    marginLeft: 10,
    padding: 5,
    backgroundColor: '#6200EE',
    borderRadius: 5,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 12,
  },
  calculatorContainer: {
    alignItems: 'center',
    marginVertical: 20,
    padding: 20, // Added padding
    backgroundColor: '#f0f0f0', // Added background color
    borderRadius: 10, // Added border radius
  },
  calculatorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  calculateButton: {
    padding: 10,
    backgroundColor: '#6200EE',
    borderRadius: 5,
    marginTop: 10,
  },
  calculateButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  calculatorResult: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
  },
  footerText: {
    marginTop: 20,
    fontSize: 14,
    color: 'gray',
  },
  totalContainer: {
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#f8f8f8',
    borderTopWidth: 1,
    borderColor: '#ddd',
  },
  totalText: {
    fontSize: 36, // Doubled font size
    fontWeight: 'bold',
  },
  buttonScrollContainer: {
    marginTop: 10,
  },
  buttonContainer: {
    flexDirection: 'row',
  },
  clearButton: {
    padding: 10,
    backgroundColor: '#6200EE',
    borderRadius: 5,
    marginRight: 10,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  undoButton: {
    padding: 10,
    backgroundColor: '#6200EE',
    borderRadius: 5,
    marginRight: 10,
  },
  undoButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  shareButton: {
    padding: 10,
    backgroundColor: '#6200EE',
    borderRadius: 5,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  calcButton: {
    padding: 20, // Increased padding
    backgroundColor: '#6200EE',
    borderRadius: 5,
    marginHorizontal: 5,
  },
  calcButtonText: {
    color: '#fff',
    fontSize: 24, // Increased font size
  },
  navigateButton: {
    padding: 10,
    backgroundColor: '#6200EE',
    borderRadius: 5,
    marginRight: 10,
  },
  navigateButtonText: {
    color: '#fff',
    fontSize: 14,
  },
});