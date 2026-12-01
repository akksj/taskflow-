# TaskFlow — MongoDB Data Model & ERD

```mermaid
erDiagram
    USER ||--o{ BOARD : owns
    USER }o--o{ BOARD : "member of"
    USER ||--o{ TASK : "assigned to"
    USER ||--o{ TASK : creates
    BOARD ||--|{ COLUMN : contains
    BOARD ||--o{ TASK : contains
    COLUMN ||--o{ TASK : holds

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password "bcrypt hashed"
        string avatar
        date createdAt
        date updatedAt
    }

    BOARD {
        ObjectId _id PK
        string title
        string description
        ObjectId owner FK
        array members "user + role"
        string inviteToken UK
        string coverColor
        date createdAt
        date updatedAt
    }

    COLUMN {
        ObjectId _id PK
        string title
        ObjectId boardId FK
        number position
        string color
        date createdAt
        date updatedAt
    }

    TASK {
        ObjectId _id PK
        string title
        string description
        ObjectId boardId FK
        ObjectId columnId FK
        array assignedTo FK
        string priority "low|medium|high|urgent"
        array labels "text + color"
        date dueDate
        number position
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }
```

## Indexes
- `Board`: `{ owner: 1 }`, `{ 'members.user': 1 }`
- `Column`: `{ boardId: 1, position: 1 }`
- `Task`: `{ boardId: 1, columnId: 1, position: 1 }`, `{ boardId: 1 }`, `{ assignedTo: 1 }`

## Transactions
Multi-document operations use Mongoose sessions and ACID transactions:
- `createBoard`: creates the Board and 4 default Columns atomically.
- `deleteBoard`: deletes the Board, all Columns, and all Tasks atomically.
- `deleteColumn`: deletes the Column and all its Tasks atomically.
- `moveTask`: shifts task positions in source and target columns and updates the moved Task atomically.
