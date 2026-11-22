function seedTestLicenses() {
    saveLicenses([
        {
            name: "Wasatch Construction LLC",
            licenseNumber: "1234567-5501",
            profession: "Contractor",
            status: "Active"
        },
        {
            name: "John Smith",
            licenseNumber: "9876543-5502",
            profession: "Electrician",
            status: "Active"
        },
        {
            name: "Mountain Plumbing LLC",
            licenseNumber: "4567890-5501",
            profession: "Contractor",
            status: "Expired"
        },
        {
            name: "Jane Doe",
            licenseNumber: "7654321-5503",
            profession: "Plumber",
            status: "Active"
        },
        {
            name: "A.R.G Innovations",
            licenseNumber: "5555555-5501",
            profession: "Contractor",
            status: "Active"
        }
    ]);
}
