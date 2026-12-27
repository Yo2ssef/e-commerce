Category Schema Design:

Field                  Type                  Required                  Unique   

name                   String                Yes                        Yes 

description            String                No                         No

image                  String                No                         No

isActive               Boolean               Yes                        No

slug                   String                Yes                        Yes


Category Endpoints & Roles:

Method        Endpoint        Role        Description

POST          /categories     ADMIN       Create Category                                      

GET	         /categories      PUBLIC      Get all categories

PATCH	     /categories/:id  ADMIN  	  Update category

DELETE	    /categories/:id	  ADMIN	      Delete category


Category DTOs & Validation:

CreateCategoryDto:
Field                  Type                  Required                  Validation

name                   String                Yes                       MinLength(3), MaxLength(50)

description            String                No                        MaxLength(500)

image                  String                No                        IsUrl()

isActive               Boolean               Yes                       IsBoolean()

slug                   String                Yes                       MinLength(3), MaxLength(100)

UpdateCategoryDto:

Field                  Type                  Required                  Validation

name                   String                No                        MinLength(3), MaxLength(50)

description            String                No                        MaxLength(500)

image                  String                No                        IsUrl()

isActive               Boolean               No                        IsBoolean()

slug                   String                No                        MinLength(3), MaxLength(100)
Category Business Logic & Edge Cases:

Business Logic:

Create a new category.
Generate slug for the category.
Prevent duplicate category names and slugs.
Allow updating category information.
Allow activating and deactivating categories using isActive.
Allow deleting a category.

Edge Cases:

Creating a category with an existing name.
Creating a category with an existing slug.
Creating a category with invalid data.
Updating a category that does not exist.
Updating a category with an existing name or slug.
Deleting a category that does not exist.
Accessing a category that does not exist.
Accessing an inactive category.
Updating a category with an empty DTO.

--------------------------------------------------------------------------------------------------------------

Brand Schema Design:

Field                  Type                  Required                  Unique

name                   String                Yes                        Yes

description            String                No                         No

logo                   String                No                         No

isActive               Boolean               Yes                        No

slug                   String                Yes                        Yes


Brand Endpoints & Roles:

Method        Endpoint        Role        Description

POST          /brands         ADMIN       Create Brand

GET           /brands         PUBLIC      Get all brands

PATCH         /brands/:id     ADMIN       Update brand

DELETE        /brands/:id     ADMIN       Delete brand


Brand DTOs & Validation:

CreateBrandDto:

Field                  Type                  Required                  Validation

name                   String                Yes                       MinLength(2), MaxLength(50)

description            String                No                        MaxLength(500)

logo                   String                No                        IsUrl()

isActive               Boolean               Yes                       IsBoolean()

slug                   String                Yes                       MinLength(2), MaxLength(100)


UpdateBrandDto:

Field                  Type                  Required                  Validation

name                   String                No                        MinLength(2), MaxLength(50)

description            String                No                        MaxLength(500)

logo                   String                No                        IsUrl()

isActive               Boolean               No                        IsBoolean()

slug                   String                No                        MinLength(2), MaxLength(100)


Brand Business Logic & Edge Cases:

Business Logic:

Create a new brand.
Generate slug for the brand.
Prevent duplicate brand names and slugs.
Allow updating brand information.
Allow activating and deactivating brands using isActive.
Allow deleting a brand.

Edge Cases:

Creating a brand with an existing name.
Creating a brand with an existing slug.
Creating a brand with invalid data.
Updating a brand that does not exist.
Updating a brand with an existing name or slug.
Deleting a brand that does not exist.
Accessing a brand that does not exist.
Accessing an inactive brand.
Updating a brand with an empty DTO.