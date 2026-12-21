/** A deliberately messy sample sales dataset: missing values, duplicates,
 *  inconsistent casing/spacing, outlier prices, and mixed number formats. */
export const SAMPLE_CSV = `Order ID,Customer Name,Product,Category,Region,Quantity,Unit Price,Total,Satisfaction,Order Date
1001,  john smith ,Wireless Mouse,Electronics,East,3,"$24.99",74.97,4.5,2024-01-15
1002,maria garcia,Desk Lamp,Home,west,1,$34.50,34.50,5,2024-01-16
1003,,USB-C Cable,Electronics,East,5,7.99,,4,2024-01-17
1004,Chen Wei,Desk Lamp,home,West,2,34.50,69,,2024-01-17
1005,John Smith,wireless mouse,electronics,east,3,24.99,74.97,4.5,2024-01-18
1006,Aisha Khan,Laptop Stand,Electronics,North,1,42,42,4.2,2024-01-19
1007,Roberto Silva,Desk Lamp,Home,,1,34.50,34.50,3.8,NA
1008,Emily Davis,Wireless Mouse,Electronics,South,10,24.99,249.90,4.8,2024-01-21
1009,,Laptop Stand,Electronics,East,2,42,84,NA,2024-01-22
1010,Maria Garcia,Desk Lamp,Home,West,1,34.50,34.50,5,2024-01-16
1011,Tom Olsen,USB-C Cable,Electronics,North,50,7.99,399.50,4,2024-01-23
1012,  sara ahmed ,Laptop Stand,Electronics,South,1,42.00,42,3.5,2024-01-24
1013,Chen Wei,Wireless Mouse,Electronics,East,4,"$24.99",99.96,,2024-01-25
1014,Priya Patel,USB-C Cable,electronics,,7,7.99,55.93,4.1,2024-01-26
1015,Roberto Silva,Desk Lamp,Home,West,1,34.50,34.50,3.8,2024-01-27
1016,Emily Davis,Laptop Stand,Electronics,South,3,42,126,4.6,2024-01-28
1017,John Smith,USB-C Cable,Electronics,East,2,7.99,15.98,4,2024-01-29
1018,Aisha Khan,Wireless Mouse,Electronics,North,1,2499.99,2499.99,1.5,2024-01-30
1019,Tom Olsen,Desk Lamp,home,west,2,34.50,69,4.4,2024-01-31
1020,Sara Ahmed,USB-C Cable,Electronics,South,3,7.99,23.97,?,2024-02-01`;
