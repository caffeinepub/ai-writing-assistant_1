import Iter "mo:core/Iter";
import Time "mo:core/Time";
import List "mo:core/List";
import Text "mo:core/Text";
import Map "mo:core/Map";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import Order "mo:core/Order";

actor {
  type ConversationId = Nat;
  type MessageId = Nat;

  type WritingMode = {
    #improve;
    #summarize;
    #translate;
    #fixGrammar;
    #toneAdjust;
  };

  type Role = {
    #user;
    #assistant;
  };

  type Message = {
    id : MessageId;
    role : Role;
    content : Text;
    timestamp : Time.Time;
    writingMode : ?WritingMode;
  };

  type Conversation = {
    id : ConversationId;
    title : Text;
    createdAt : Time.Time;
    updatedAt : Time.Time;
    messages : [Message];
    lastMessage : ?Text;
  };

  module Conversation {
    public func compare(c1 : Conversation, c2 : Conversation) : Order.Order {
      Nat.compare(c1.id, c2.id);
    };
  };

  var nextConversationId : ConversationId = 1;
  var nextMessageId : MessageId = 1;

  let conversations = Map.empty<Principal, Map.Map<ConversationId, Conversation>>();

  func getUserConversations(caller : Principal) : Map.Map<ConversationId, Conversation> {
    switch (conversations.get(caller)) {
      case (null) { Runtime.trap("No conversations found for user") };
      case (?userConvs) { userConvs };
    };
  };

  func validateTitle(title : Text) : () {
    if (title.size() > 100) {
      Runtime.trap("Title must be less than 100 characters");
    };
    if (title.size() == 0) {
      Runtime.trap("Title cannot be empty");
    };
  };

  func sortConversationsById(conversationsArray : [Conversation]) : [Conversation] {
    conversationsArray.sort();
  };

  public shared ({ caller }) func createConversation(title : Text) : async ConversationId {
    validateTitle(title);

    let newConversation : Conversation = {
      id = nextConversationId;
      title;
      createdAt = Time.now();
      updatedAt = Time.now();
      messages = [];
      lastMessage = null;
    };

    let userConversations = switch (conversations.get(caller)) {
      case (null) { Map.empty<ConversationId, Conversation>() };
      case (?existing) { existing };
    };

    userConversations.add(nextConversationId, newConversation);
    conversations.add(caller, userConversations);

    nextConversationId += 1;
    newConversation.id;
  };

  public query ({ caller }) func listConversations() : async [Conversation] {
    if (not conversations.containsKey(caller)) {
      return [];
    };
    let userConvs = getUserConversations(caller);
    let convValues = userConvs.values().toArray();
    let sortedConvs = sortConversationsById(convValues);
    sortedConvs;
  };

  public query ({ caller }) func getConversation(id : ConversationId) : async Conversation {
    let userConvs = getUserConversations(caller);
    switch (userConvs.get(id)) {
      case (null) { Runtime.trap("Conversation not found") };
      case (?conv) { conv };
    };
  };

  public shared ({ caller }) func deleteConversation(id : ConversationId) : async () {
    let userConvs = getUserConversations(caller);

    let existed = userConvs.containsKey(id);

    userConvs.remove(id);
    conversations.add(caller, userConvs);

    if (not existed) {
      Runtime.trap("Conversation not found");
    };
  };

  public shared ({ caller }) func updateConversationTitle(id : ConversationId, title : Text) : async () {
    validateTitle(title);

    let userConvs = getUserConversations(caller);

    switch (userConvs.get(id)) {
      case (null) { Runtime.trap("Conversation not found") };
      case (?conv) {
        let updatedConv = {
          conv with
          title;
          updatedAt = Time.now();
        };
        userConvs.add(id, updatedConv);
        conversations.add(caller, userConvs);
      };
    };
  };

  public shared ({ caller }) func addMessageToConversation(conversationId : ConversationId, role : Role, content : Text, writingMode : ?WritingMode) : async MessageId {
    if (content.size() == 0) {
      Runtime.trap("Message content cannot be empty");
    };

    let userConvs = getUserConversations(caller);

    switch (userConvs.get(conversationId)) {
      case (null) { Runtime.trap("Conversation not found") };
      case (?conv) {
        let newMessage : Message = {
          id = nextMessageId;
          role;
          content;
          timestamp = Time.now();
          writingMode;
        };

        let messagesList = List.fromArray<Message>(conv.messages);
        messagesList.add(newMessage);
        let updatedMessages = messagesList.toArray();
        let updatedConv = {
          conv with
          messages = updatedMessages;
          updatedAt = Time.now();
          lastMessage = ?content;
        };

        userConvs.add(conversationId, updatedConv);
        conversations.add(caller, userConvs);

        nextMessageId += 1;
        newMessage.id;
      };
    };
  };
};
